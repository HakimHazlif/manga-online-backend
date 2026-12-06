import request from 'supertest'
import sharp from 'sharp'
import { existsSync } from 'fs'
import { rm } from 'fs/promises'
import { app } from '../../app'
import { clearMailQueue } from '../setup/waitForMailJob'
import { chapterDirectory } from '../../features/chapter/utils/pages.file'
import {
  CHAPTER_BASE,
  createChapter,
  createMangaFor,
  createPage,
  loginAsEditor,
  loginWithPermissions,
  pageRepository,
  uniq
} from '../helpers/chapter.helpers'

type Row = Record<string, any>

const png = () =>
  sharp({
    create: { width: 8, height: 8, channels: 3, background: '#fff' }
  })
    .png()
    .toBuffer()

const directories: string[] = []

/** Remembers a chapter folder so the test can remove the files it wrote. */
const track = (mangaSlug: string, chapterSlug: string) => {
  const directory = chapterDirectory(mangaSlug, chapterSlug)
  directories.push(directory)
  return directory
}

const pagesOf = async (chapterId: string) =>
  (await pageRepository().find({ where: { chapterId } })).sort(
    (a: Row, b: Row) => a.slug - b.slug
  )

describe('Dashboard chapter endpoints', () => {
  beforeEach(async () => {
    await clearMailQueue()
  })

  afterEach(async () => {
    await Promise.all(
      directories.splice(0).map((d) => rm(d, { recursive: true, force: true }))
    )
  })

  describe('GET /chapters/mine', () => {
    it('rejects a user without manage_chapters with 403', async () => {
      const user = await loginAsEditor([])

      const res = await request(app)
        .get(`${CHAPTER_BASE}/mine`)
        .set('Cookie', user.cookieHeader)

      expect(res.status).toBe(403)
    })

    it('lists only the chapters of the user', async () => {
      const user = await loginWithPermissions('manage_chapters', 'add_chapter')
      const other = await loginAsEditor()
      const mine = await createChapter({
        mangaId: (await createMangaFor(user.userId)).id,
        userId: user.userId
      })
      await createChapter({
        mangaId: (await createMangaFor(other.userId)).id,
        userId: other.userId
      })

      const res = await request(app)
        .get(`${CHAPTER_BASE}/mine`)
        .set('Cookie', user.cookieHeader)

      expect(res.status).toBe(200)
      expect(res.body.data.map((c: Row) => c.id)).toEqual([mine.id])
      expect(res.body.data[0]).toEqual(
        expect.objectContaining({
          userId: user.userId,
          manga: expect.objectContaining({
            id: mine.mangaId,
            slug: expect.any(String),
            name: expect.any(String)
          })
        })
      )
    })

    it.each([
      'add_chapter_to_any_manga',
      'edit_any_chapter',
      'delete_any_chapter'
    ])('lists the chapters of everyone with %s', async (permission) => {
      const user = await loginWithPermissions('manage_chapters', permission)
      const other = await loginAsEditor()
      const theirs = await createChapter({
        mangaId: (await createMangaFor(other.userId)).id,
        userId: other.userId
      })

      const res = await request(app)
        .get(`${CHAPTER_BASE}/mine?limit=100&sortBy=createdAt&sortOrder=DESC`)
        .set('Cookie', user.cookieHeader)

      expect(res.status).toBe(200)
      expect(res.body.data.map((c: Row) => c.id)).toContain(theirs.id)
    })
  })

  describe('POST /chapters (multipart)', () => {
    it('creates the chapter with pages numbered 1..n in file order', async () => {
      const user = await loginAsEditor()
      const manga = await createMangaFor(user.userId)
      const slug = `chapter-${uniq()}`
      track(manga.slug, slug)

      const res = await request(app)
        .post(CHAPTER_BASE)
        .set('Cookie', user.cookieHeader)
        .field('mangaId', manga.id)
        .field('slug', slug)
        .field('number', '12.5')
        .field('volume', '2')
        .attach('images', await png(), 'b.png')
        .attach('images', await png(), 'a.png')
        .attach('images', await png(), 'c.png')

      expect(res.status).toBe(201)
      const pages = await pagesOf(res.body.data.id)
      expect(pages.map((p: Row) => p.slug)).toEqual([1, 2, 3])
      for (const page of pages)
        expect(
          existsSync(`${chapterDirectory(manga.slug, slug)}/${page.image}`)
        ).toBe(true)
    })

    it('rejects a file that is not an image with 400', async () => {
      const user = await loginAsEditor()
      const manga = await createMangaFor(user.userId)

      const res = await request(app)
        .post(CHAPTER_BASE)
        .set('Cookie', user.cookieHeader)
        .field('mangaId', manga.id)
        .field('slug', `chapter-${uniq()}`)
        .field('number', '1')
        .attach('images', Buffer.from('nope'), {
          filename: 'x.txt',
          contentType: 'text/plain'
        })

      expect(res.status).toBe(400)
    })

    it('rejects a request without images with 400', async () => {
      const user = await loginAsEditor()
      const manga = await createMangaFor(user.userId)

      const res = await request(app)
        .post(CHAPTER_BASE)
        .set('Cookie', user.cookieHeader)
        .field('mangaId', manga.id)
        .field('slug', `chapter-${uniq()}`)
        .field('number', '1')

      expect(res.status).toBe(400)
    })

    it('does not let edit_any_chapter add a chapter to the manga of someone else', async () => {
      const user = await loginWithPermissions('add_chapter', 'edit_any_chapter')
      const other = await loginAsEditor()
      const manga = await createMangaFor(other.userId)

      const res = await request(app)
        .post(CHAPTER_BASE)
        .set('Cookie', user.cookieHeader)
        .field('mangaId', manga.id)
        .field('slug', `chapter-${uniq()}`)
        .field('number', '1')
        .attach('images', await png(), 'a.png')

      expect(res.status).toBe(403)
    })
  })

  describe('GET and PUT /chapters/:id/pages', () => {
    const setup = async () => {
      const user = await loginAsEditor()
      const manga = await createMangaFor(user.userId)
      const chapter = await createChapter({
        mangaId: manga.id,
        userId: user.userId,
        slug: `chapter-${uniq()}`
      })
      track(manga.slug, chapter.slug)
      const p1 = await createPage(chapter.id, { slug: 1 })
      const p2 = await createPage(chapter.id, { slug: 2 })
      const p3 = await createPage(chapter.id, { slug: 3 })

      return { user, chapter, p1, p2, p3 }
    }

    const sync = (cookie: string, id: string, order: unknown) =>
      request(app)
        .put(`${CHAPTER_BASE}/${id}/pages`)
        .set('Cookie', cookie)
        .field('order', JSON.stringify(order))

    it('returns the pages ordered by slug', async () => {
      const { user, chapter, p1, p2, p3 } = await setup()

      const res = await request(app)
        .get(`${CHAPTER_BASE}/${chapter.id}/pages`)
        .set('Cookie', user.cookieHeader)

      expect(res.status).toBe(200)
      expect(res.body.data.map((p: Row) => p.id)).toEqual([p1.id, p2.id, p3.id])
    })

    it('reorders, removes and adds in one request, ending with slugs 1..n', async () => {
      const { user, chapter, p1, p2, p3 } = await setup()

      const res = await sync(user.cookieHeader, chapter.id, [
        { id: p3.id },
        { upload: 0 },
        { id: p1.id }
      ]).attach('images', await png(), 'new.png')

      expect(res.status).toBe(200)
      expect(res.body.data.map((p: Row) => p.slug)).toEqual([1, 2, 3])
      expect(res.body.data[0].id).toBe(p3.id)
      expect(res.body.data[2].id).toBe(p1.id)
      expect(await pageRepository().findOneBy({ id: p2.id })).toBeNull()
    })

    it.each([
      ['a duplicated page id', (p: Row) => [{ id: p.p1.id }, { id: p.p1.id }]],
      [
        'a page of another chapter',
        () => [{ id: 'a6f0d6a4-0000-4000-8000-000000000000' }]
      ],
      ['an upload that has no file', () => [{ upload: 0 }]]
    ])('rejects %s with 400 and changes nothing', async (_name, makeOrder) => {
      const ctx = await setup()

      const res = await sync(
        ctx.user.cookieHeader,
        ctx.chapter.id,
        makeOrder(ctx)
      )

      expect(res.status).toBe(400)
      expect((await pagesOf(ctx.chapter.id)).map((p: Row) => p.id)).toEqual([
        ctx.p1.id,
        ctx.p2.id,
        ctx.p3.id
      ])
    })

    it('rejects an editor who does not own the chapter with 403', async () => {
      const { chapter, p1 } = await setup()
      const other = await loginAsEditor()

      const res = await sync(other.cookieHeader, chapter.id, [{ id: p1.id }])

      expect(res.status).toBe(403)
    })
  })

  describe('chapter folders', () => {
    it('moves the folder when the slug changes and removes it on delete', async () => {
      const user = await loginAsEditor()
      const manga = await createMangaFor(user.userId)
      const slug = `chapter-${uniq()}`
      const renamed = `chapter-${uniq()}`
      track(manga.slug, slug)
      track(manga.slug, renamed)

      const created = await request(app)
        .post(CHAPTER_BASE)
        .set('Cookie', user.cookieHeader)
        .field('mangaId', manga.id)
        .field('slug', slug)
        .field('number', '1')
        .attach('images', await png(), 'a.png')
      const id = created.body.data.id

      const patched = await request(app)
        .patch(`${CHAPTER_BASE}/${id}`)
        .set('Cookie', user.cookieHeader)
        .send({ slug: renamed })

      expect(patched.status).toBe(200)
      expect(existsSync(chapterDirectory(manga.slug, slug))).toBe(false)
      expect(existsSync(chapterDirectory(manga.slug, renamed))).toBe(true)

      const deleted = await request(app)
        .delete(`${CHAPTER_BASE}/${id}`)
        .set('Cookie', user.cookieHeader)

      expect(deleted.status).toBe(204)
      expect(existsSync(chapterDirectory(manga.slug, renamed))).toBe(false)
    })
  })
})
