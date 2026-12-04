import { mkdir, rm, writeFile } from 'fs/promises'
import path from 'path'
import { randomInt } from 'crypto'
import AdmZip from 'adm-zip'
import sharp from 'sharp'
import request from 'supertest'
import { app } from '../../app'
import { IPage } from '../../features/chapter/page/page.interface'
import { SEED_USERS } from '../../seed/e2e/seed.constants'
import {
  CHAPTER_BASE,
  chapterRepository,
  createChapter,
  createPage
} from '../helpers/chapter.helpers'
import { onCleanup, runCleanups, uniq } from '../helpers/db.helpers'
import {
  createOwnedManga,
  expectResourceNotFound,
  unknownId
} from '../helpers/manga.helpers'

const IMAGES_ROOT = path.join(process.cwd(), 'public', 'img', 'manga')

afterEach(runCleanups)

// ───────────────────────────── Fixtures ─────────────────────────────

type Format = 'jpeg' | 'png' | 'webp'

/** A real, decodable image of one colour. */
function image(format: Format, red = 200, alpha = 1): Promise<Buffer> {
  return sharp({
    create: {
      width: 12,
      height: 18,
      channels: 4,
      background: { r: red, g: 20, b: 20, alpha }
    }
  })
    .toFormat(format)
    .toBuffer()
}

/** A manga and a chapter of this test, with an empty image folder on disk. */
async function seedChapter(chapterSlug = `chapter-${uniq()}`) {
  const userId = SEED_USERS.admin.id
  const manga = await createOwnedManga(userId)
  const chapter = await createChapter({
    mangaId: manga.id,
    userId,
    slug: chapterSlug
  })

  const mangaDir = path.join(IMAGES_ROOT, manga.slug)
  const directory = path.join(mangaDir, chapterSlug)

  onCleanup(() => rm(mangaDir, { recursive: true, force: true }))
  await mkdir(mangaDir, { recursive: true })

  return { userId, manga, chapter, mangaDir, directory }
}

type Seeded = Awaited<ReturnType<typeof seedChapter>>

/** Writes `content` in the chapter folder (when given) and creates the page row. */
async function addPage(
  { chapter, directory }: Seeded,
  slug: number,
  file: string,
  content?: Buffer,
  data: Partial<IPage> = {}
) {
  if (content) {
    await mkdir(directory, { recursive: true })
    await writeFile(path.join(directory, file), content)
  }

  return createPage(chapter.id, { slug, image: file, ...data })
}

// ───────────────────────────── Requests ─────────────────────────────

const randomIp = () =>
  `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`

/** A guest download from its own IP, so the rate limit never interferes. */
function download(id: string) {
  return request(app)
    .get(`${CHAPTER_BASE}/${id}/download`)
    .set('X-Forwarded-For', randomIp())
    .buffer(true)
    .parse((res, done) => {
      const chunks: Buffer[] = []
      res.on('data', (chunk: Buffer) => chunks.push(chunk))
      res.on('error', (error: Error) => done(error, null))
      res.on('end', () => {
        const body = Buffer.concat(chunks)
        const isJson = res.headers['content-type']?.includes('json')

        done(null, isJson ? JSON.parse(body.toString('utf8')) : body)
      })
    })
}

const entriesOf = (body: Buffer) => new AdmZip(body).getEntries()
const namesOf = (body: Buffer) => entriesOf(body).map((e) => e.entryName)

function contentOf(body: Buffer, name: string): Buffer {
  const entry = entriesOf(body).find((e) => e.entryName === name)
  if (!entry) throw new Error(`No "${name}" in the archive`)

  return entry.getData() // also verifies the CRC
}

// ───────────────────────────── Tests ─────────────────────────────

describe('GET /chapters/:id/download', () => {
  describe('the archive', () => {
    it('is sent to a guest as a ZIP attachment named after the manga and the chapter', async () => {
      const seeded = await seedChapter()
      await addPage(seeded, 1, 'a.jpg', await image('jpeg'))

      const res = await download(seeded.chapter.id)

      expect(res.status).toBe(200)
      expect(res.headers['content-type']).toBe('application/zip')
      const fileName = `${seeded.manga.slug}-${seeded.chapter.slug}.zip`
      // quotes are optional for a simple file name
      expect(res.headers['content-disposition']).toMatch(
        new RegExp(`^attachment; filename="?${fileName.replace('.', '\\.')}"?$`)
      )
      expect(res.body.subarray(0, 2).toString()).toBe('PK')
    })

    it('holds one chapter folder with files numbered and ordered by page slug', async () => {
      const seeded = await seedChapter()
      const content = await image('jpeg')
      // created out of order; 10 must come after 2, and the file names are irrelevant
      await addPage(seeded, 10, 'a.jpg', content)
      await addPage(seeded, 1000, 'b.jpg', content)
      await addPage(seeded, 2, 'z.jpg', content)
      await addPage(seeded, 1, 'm.jpg', content)

      const res = await download(seeded.chapter.id)

      expect(res.status).toBe(200)
      const folder = seeded.chapter.slug
      expect(namesOf(res.body)).toEqual([
        `${folder}/001.jpg`,
        `${folder}/002.jpg`,
        `${folder}/010.jpg`,
        `${folder}/1000.jpg`
      ])
    })

    it('contains every page of a long chapter with the matching content', async () => {
      const seeded = await seedChapter()
      const contents: Buffer[] = []

      for (let slug = 1; slug <= 30; slug++) {
        contents.push(await image('jpeg', slug * 8))
        await addPage(seeded, slug, `${slug}.jpg`, contents[slug - 1])
      }

      const res = await download(seeded.chapter.id)

      expect(res.status).toBe(200)
      expect(namesOf(res.body)).toHaveLength(30)
      contents.forEach((content, i) => {
        const name = `${seeded.chapter.slug}/${String(i + 1).padStart(3, '0')}.jpg`
        expect(contentOf(res.body, name).equals(content)).toBe(true)
      })
    })

    it('serves concurrent downloads of the same chapter completely', async () => {
      const seeded = await seedChapter()
      await addPage(seeded, 1, '1.jpg', await image('jpeg'))
      await addPage(seeded, 2, '2.png', await image('png'))

      const responses = await Promise.all(
        Array.from({ length: 4 }, () => download(seeded.chapter.id))
      )

      for (const res of responses) {
        expect(res.status).toBe(200)
        expect(namesOf(res.body)).toHaveLength(2)
      }
    })

    it('does not count a view', async () => {
      const seeded = await seedChapter()
      await addPage(seeded, 1, '1.jpg', await image('jpeg'))

      await download(seeded.chapter.id).expect(200)

      const row = await chapterRepository().findOne({
        where: { id: seeded.chapter.id }
      })
      expect(row?.views).toBe(0)
    })
  })

  describe('JPG output', () => {
    it('adds a JPEG page byte for byte', async () => {
      const seeded = await seedChapter()
      const content = await image('jpeg')
      await addPage(seeded, 1, 'page.jpeg', content)

      const res = await download(seeded.chapter.id)

      const stored = contentOf(res.body, `${seeded.chapter.slug}/001.jpg`)
      expect(stored.equals(content)).toBe(true)
    })

    it.each<[Format]>([['png'], ['webp']])(
      'converts a %s page to JPEG and keeps its size',
      async (format) => {
        const seeded = await seedChapter()
        await addPage(seeded, 1, `page.${format}`, await image(format))

        const res = await download(seeded.chapter.id)

        const meta = await sharp(
          contentOf(res.body, `${seeded.chapter.slug}/001.jpg`)
        ).metadata()
        expect(meta).toMatchObject({ format: 'jpeg', width: 12, height: 18 })
      }
    )

    it('detects the format from the content, not the extension', async () => {
      const seeded = await seedChapter()
      await addPage(seeded, 1, 'really-a-png.jpg', await image('png'))

      const res = await download(seeded.chapter.id)

      const meta = await sharp(
        contentOf(res.body, `${seeded.chapter.slug}/001.jpg`)
      ).metadata()
      expect(meta.format).toBe('jpeg')
    })

    it('puts transparent areas on a white background', async () => {
      const seeded = await seedChapter()
      await addPage(seeded, 1, 'clear.png', await image('png', 0, 0))

      const res = await download(seeded.chapter.id)

      const { data } = await sharp(
        contentOf(res.body, `${seeded.chapter.slug}/001.jpg`)
      )
        .raw()
        .toBuffer({ resolveWithObject: true })
      expect(Math.min(data[0], data[1], data[2])).toBeGreaterThanOrEqual(250)
    })
  })

  describe('the stored image value', () => {
    it.each([
      ['a file name', (_: Seeded) => 'page.jpg'],
      [
        'a public path',
        ({ manga, chapter }: Seeded) =>
          `/img/manga/${manga.slug}/${chapter.slug}/page.jpg`
      ]
    ])('is accepted as %s', async (_label, stored) => {
      const seeded = await seedChapter()
      const content = await image('jpeg')
      await addPage(seeded, 1, 'page.jpg', content, { image: stored(seeded) })

      const res = await download(seeded.chapter.id)

      expect(res.status).toBe(200)
      const entry = contentOf(res.body, `${seeded.chapter.slug}/001.jpg`)
      expect(entry.equals(content)).toBe(true)
    })
  })

  describe('skipped pages', () => {
    /** A good page 1, the page(s) under test, and a good page 9 after them. */
    async function expectOnlyGoodPages(
      arrange: (seeded: Seeded) => Promise<unknown>
    ) {
      const seeded = await seedChapter()
      const content = await image('jpeg')
      await addPage(seeded, 1, 'first.jpg', content)
      await arrange(seeded)
      await addPage(seeded, 9, 'last.jpg', content)

      const res = await download(seeded.chapter.id)

      expect(res.status).toBe(200)
      expect(namesOf(res.body)).toEqual([
        `${seeded.chapter.slug}/001.jpg`,
        `${seeded.chapter.slug}/009.jpg`
      ])
    }

    it('skips an external page, even if a local file has the same name', async () => {
      await expectOnlyGoodPages(async (seeded) =>
        addPage(seeded, 2, 'ext.jpg', await image('jpeg'), {
          external: true,
          image: 'https://example.com/ext.jpg'
        })
      )
    })

    it.each([
      ['no image', null],
      ['an empty image', '']
    ])('skips a page with %s', async (_label, value) => {
      await expectOnlyGoodPages((seeded) =>
        addPage(seeded, 2, 'unused.jpg', undefined, { image: value })
      )
    })

    it('skips a page whose file is missing', async () => {
      await expectOnlyGoodPages((seeded) => addPage(seeded, 2, 'gone.jpg'))
    })

    it('skips a page whose image points to a directory', async () => {
      await expectOnlyGoodPages(async (seeded) => {
        await mkdir(path.join(seeded.directory, 'folder.jpg'))
        await addPage(seeded, 2, 'folder.jpg')
      })
    })

    it.each([
      ['corrupt', Buffer.from('this is not an image')],
      ['empty', Buffer.alloc(0)]
    ])('skips a page whose file is %s', async (_label, content) => {
      await expectOnlyGoodPages((seeded) =>
        addPage(seeded, 2, 'bad.jpg', content)
      )
    })

    it('skips a bad first page and still sends the following ones', async () => {
      const seeded = await seedChapter()
      await mkdir(seeded.directory)
      await addPage(seeded, 1, 'gone.jpg')
      await addPage(seeded, 2, 'good.jpg', await image('jpeg'))

      const res = await download(seeded.chapter.id)

      expect(res.status).toBe(200)
      expect(namesOf(res.body)).toEqual([`${seeded.chapter.slug}/002.jpg`])
    })
  })

  describe('isolation and path safety', () => {
    it('ignores files in the folder that no page refers to', async () => {
      const seeded = await seedChapter()
      await addPage(seeded, 1, 'page.jpg', await image('jpeg'))
      await writeFile(
        path.join(seeded.directory, 'extra.jpg'),
        await image('jpeg')
      )

      const res = await download(seeded.chapter.id)

      expect(namesOf(res.body)).toEqual([`${seeded.chapter.slug}/001.jpg`])
    })

    it('sends only the pages of the requested chapter', async () => {
      const seeded = await seedChapter()
      const otherSlug = `chapter-${uniq()}`
      const other = await createChapter({
        mangaId: seeded.manga.id,
        userId: seeded.userId,
        slug: otherSlug,
        number: 2
      })
      await addPage(seeded, 1, 'mine.jpg', await image('jpeg'))
      await addPage(
        {
          ...seeded,
          chapter: other,
          directory: path.join(seeded.mangaDir, otherSlug)
        },
        2,
        'theirs.jpg',
        await image('jpeg')
      )

      const res = await download(seeded.chapter.id)

      expect(namesOf(res.body)).toEqual([`${seeded.chapter.slug}/001.jpg`])
    })

    it.each([
      ['a relative path', () => '../secret.jpg'],
      ['an absolute path', (dir: string) => path.join(dir, 'secret.jpg')]
    ])(
      'never reads outside the chapter folder through %s in the image',
      async (_label, stored) => {
        const seeded = await seedChapter()
        await writeFile(
          path.join(seeded.mangaDir, 'secret.jpg'),
          await image('jpeg')
        )
        await mkdir(seeded.directory)
        await addPage(seeded, 1, 'secret.jpg', undefined, {
          image: stored(seeded.mangaDir)
        })

        const res = await download(seeded.chapter.id)

        expectResourceNotFound(res)
      }
    )

    it.each([['..'], ['.'], ['../..']])(
      'never builds a folder from the chapter slug "%s"',
      async (slug) => {
        const userId = SEED_USERS.admin.id
        const manga = await createOwnedManga(userId)
        const chapter = await createChapter({
          mangaId: manga.id,
          userId,
          slug
        })
        const mangaDir = path.join(IMAGES_ROOT, manga.slug)
        const target = path.join(mangaDir, slug)
        const file = `leak-${uniq()}.jpg`
        await mkdir(mangaDir, { recursive: true })
        await writeFile(path.join(target, file), await image('jpeg'))
        onCleanup(async () => {
          await rm(path.join(target, file), { force: true })
          await rm(mangaDir, { recursive: true, force: true })
        })
        await createPage(chapter.id, { slug: 1, image: file })

        const res = await download(chapter.id)

        expectResourceNotFound(res)
      }
    )
  })

  describe('errors', () => {
    it('answers 404 for a chapter without pages', async () => {
      const { chapter } = await seedChapter()

      const res = await download(chapter.id)

      expectResourceNotFound(res)
      expect(res.headers['content-disposition']).toBeUndefined()
    })

    it('answers 404 when every page is skipped', async () => {
      const seeded = await seedChapter()
      await addPage(seeded, 1, 'gone.jpg')
      await addPage(seeded, 2, 'none.jpg', undefined, { image: null })
      await addPage(seeded, 3, 'ext.jpg', undefined, { external: true })

      const res = await download(seeded.chapter.id)

      expectResourceNotFound(res)
      expect(res.headers['content-disposition']).toBeUndefined()
    })

    it('answers 404 for an unknown chapter', async () => {
      const res = await download(unknownId())

      expectResourceNotFound(res)
    })

    it.each([['1'], ['not-a-uuid']])(
      'answers 400 for the invalid id "%s"',
      async (id) => {
        const res = await download(id)

        expect(res.status).toBe(400)
      }
    )
  })
})
