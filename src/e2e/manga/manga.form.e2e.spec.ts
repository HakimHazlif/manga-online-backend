import request from 'supertest'
import sharp from 'sharp'
import { existsSync } from 'fs'
import { rm } from 'fs/promises'
import { app } from '../../app'
import { seedId } from '../../seed/e2e/seed.constants'
import { mangaRepository } from '../../features/manga/manga.module'
import {
  onCleanup,
  runCleanups,
  trackCreated,
  uniq
} from '../helpers/db.helpers'
import { loginWithPermissions } from '../helpers/chapter.helpers'
import {
  createOwnedManga,
  MANGA_BASE,
  unknownId,
  validMangaBody
} from '../helpers/manga.helpers'
import { coverPath, mangaDirectory } from '../../features/manga/util/cover.file'

const COMICTYPES_BASE = '/api/v4/comictypes'

const png = () =>
  sharp({ create: { width: 8, height: 8, channels: 3, background: '#fff' } })
    .png()
    .toBuffer()

/** Removes the manga folder a test wrote its cover into. */
const trackFolder = (slug: string) =>
  onCleanup(() => rm(mangaDirectory(slug), { recursive: true, force: true }))

/** The ids of the categories linked to a manga, read through the repository. */
const categoriesOf = async (mangaId: string): Promise<string[]> => {
  const manga = await mangaRepository.findOne({
    where: { id: mangaId },
    include: { categories: true }
  })

  return (manga?.categories ?? []).map(({ id }) => id)
}

describe('Manga form: type, categories, cover and hot', () => {
  afterEach(runCleanups)

  // ──────────────────────────── GET /comictypes ────────────────────────────
  describe('GET /comictypes', () => {
    it('lists the comic types to a guest', async () => {
      const res = await request(app).get(COMICTYPES_BASE)

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBeGreaterThan(0)
      expect(res.body.data[0]).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          label: expect.any(String)
        })
      )
    })
  })

  // ───────────────────────────── POST /manga ─────────────────────────────
  describe('POST /manga', () => {
    it('creates a manga with a type and existing categories (JSON)', async () => {
      const user = await loginWithPermissions('add_manga')
      const categoryIds = [seedId('category', 2), seedId('category', 3)]

      const res = await request(app)
        .post(MANGA_BASE)
        .set('Cookie', user.cookieHeader)
        .send(validMangaBody({ categoryIds }))

      expect(res.status).toBe(201)
      trackCreated(mangaRepository, res)
      expect(res.body.data.typeId).toBe(seedId('comictype', 1))
      expect((await categoriesOf(res.body.data.id)).sort()).toEqual(
        [...categoryIds].sort()
      )
    })

    it('saves the cover as WebP and sets cover to true (multipart)', async () => {
      const user = await loginWithPermissions('add_manga')
      const body = validMangaBody()
      trackFolder(body.slug)

      const res = await request(app)
        .post(MANGA_BASE)
        .set('Cookie', user.cookieHeader)
        .field('name', body.name)
        .field('slug', body.slug)
        .field('statusId', body.statusId)
        .field('typeId', body.typeId)
        .field('categoryIds', JSON.stringify([seedId('category', 2)]))
        .attach('cover', await png(), 'cover.png')

      expect(res.status).toBe(201)
      trackCreated(mangaRepository, res)
      expect(res.body.data.cover).toBe(true)
      expect(existsSync(coverPath(body.slug))).toBe(true)
      expect((await sharp(coverPath(body.slug)).metadata()).format).toBe('webp')
    })

    it('rejects a file that is not an image with 400 and creates nothing', async () => {
      const user = await loginWithPermissions('add_manga')
      const body = validMangaBody()

      const res = await request(app)
        .post(MANGA_BASE)
        .set('Cookie', user.cookieHeader)
        .field('name', body.name)
        .field('slug', body.slug)
        .field('statusId', body.statusId)
        .attach('cover', Buffer.from('not an image'), {
          filename: 'cover.png',
          contentType: 'image/png'
        })

      expect(res.status).toBe(400)
      expect(await mangaRepository.findOneBy({ slug: body.slug })).toBeNull()
      expect(existsSync(coverPath(body.slug))).toBe(false)
    })

    it('rejects an unknown type with 400 and removes the cover file', async () => {
      const user = await loginWithPermissions('add_manga')
      const body = validMangaBody({ typeId: unknownId() })
      trackFolder(body.slug)

      const res = await request(app)
        .post(MANGA_BASE)
        .set('Cookie', user.cookieHeader)
        .field('name', body.name)
        .field('slug', body.slug)
        .field('statusId', body.statusId)
        .field('typeId', body.typeId)
        .attach('cover', await png(), 'cover.png')

      expect(res.status).toBe(400)
      expect(await mangaRepository.findOneBy({ slug: body.slug })).toBeNull()
      expect(existsSync(coverPath(body.slug))).toBe(false)
    })

    it('rejects an unknown category with 400 and creates nothing', async () => {
      const user = await loginWithPermissions('add_manga')
      const body = validMangaBody({
        categoryIds: [seedId('category', 2), unknownId()]
      })

      const res = await request(app)
        .post(MANGA_BASE)
        .set('Cookie', user.cookieHeader)
        .send(body)

      expect(res.status).toBe(400)
      expect(await mangaRepository.findOneBy({ slug: body.slug })).toBeNull()
    })

    it('does not let add_manga set hot', async () => {
      const user = await loginWithPermissions('add_manga')
      const body = validMangaBody({ hot: true })

      const res = await request(app)
        .post(MANGA_BASE)
        .set('Cookie', user.cookieHeader)
        .send(body)

      expect(res.status).toBe(403)
      expect(await mangaRepository.findOneBy({ slug: body.slug })).toBeNull()
    })

    it('lets add_manga with manage_hot_manga set hot', async () => {
      const user = await loginWithPermissions('add_manga', 'manage_hot_manga')

      const res = await request(app)
        .post(MANGA_BASE)
        .set('Cookie', user.cookieHeader)
        .send(validMangaBody({ hot: true }))

      expect(res.status).toBe(201)
      trackCreated(mangaRepository, res)
      expect(res.body.data.hot).toBe(true)
    })

    it('does not let manage_hot_manga alone create a manga', async () => {
      const user = await loginWithPermissions('manage_hot_manga')

      const res = await request(app)
        .post(MANGA_BASE)
        .set('Cookie', user.cookieHeader)
        .send(validMangaBody())

      expect(res.status).toBe(403)
    })
  })

  // ─────────────────────────── PATCH /manga/:id ───────────────────────────
  describe('PATCH /manga/:id', () => {
    it('updates the descriptive fields, type and categories of the own manga', async () => {
      const user = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(user.userId)

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', user.cookieHeader)
        .send({
          author: 'Some Author',
          caution: true,
          typeId: seedId('comictype', 2),
          categoryIds: [seedId('category', 2)]
        })

      expect(res.status).toBe(200)
      const row = await mangaRepository.findOneBy({ id: manga.id })
      expect(row?.author).toBe('Some Author')
      expect(row?.caution).toBe(true)
      expect(row?.typeId).toBe(seedId('comictype', 2))
      expect(await categoriesOf(manga.id)).toEqual([seedId('category', 2)])
    })

    it('replaces the categories and clears them with an empty list', async () => {
      const user = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(user.userId)
      const url = `${MANGA_BASE}/${manga.id}`

      await request(app)
        .patch(url)
        .set('Cookie', user.cookieHeader)
        .send({ categoryIds: [seedId('category', 2), seedId('category', 3)] })
      const replaced = await request(app)
        .patch(url)
        .set('Cookie', user.cookieHeader)
        .send({ categoryIds: [seedId('category', 4)] })

      expect(replaced.status).toBe(200)
      expect(await categoriesOf(manga.id)).toEqual([seedId('category', 4)])

      const cleared = await request(app)
        .patch(url)
        .set('Cookie', user.cookieHeader)
        .send({ categoryIds: [] })

      expect(cleared.status).toBe(200)
      expect(await categoriesOf(manga.id)).toEqual([])
    })

    it('keeps the old categories when the new list has an unknown one', async () => {
      const user = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(user.userId)
      const url = `${MANGA_BASE}/${manga.id}`
      await request(app)
        .patch(url)
        .set('Cookie', user.cookieHeader)
        .send({ categoryIds: [seedId('category', 2)] })

      const res = await request(app)
        .patch(url)
        .set('Cookie', user.cookieHeader)
        .send({ categoryIds: [seedId('category', 3), unknownId()] })

      expect(res.status).toBe(400)
      expect(await categoriesOf(manga.id)).toEqual([seedId('category', 2)])
    })

    it('replaces the cover from a file and removes it with cover=false', async () => {
      const user = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(user.userId)
      trackFolder(manga.slug)
      const url = `${MANGA_BASE}/${manga.id}`

      const uploaded = await request(app)
        .patch(url)
        .set('Cookie', user.cookieHeader)
        .attach('cover', await png(), 'cover.png')

      expect(uploaded.status).toBe(200)
      expect(existsSync(coverPath(manga.slug))).toBe(true)
      expect((await mangaRepository.findOneBy({ id: manga.id }))?.cover).toBe(
        true
      )

      const removed = await request(app)
        .patch(url)
        .set('Cookie', user.cookieHeader)
        .field('cover', 'false')

      expect(removed.status).toBe(200)
      expect(existsSync(coverPath(manga.slug))).toBe(false)
      expect((await mangaRepository.findOneBy({ id: manga.id }))?.cover).toBe(
        false
      )
    })

    it('moves the cover when the slug changes', async () => {
      const user = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(user.userId)
      const newSlug = `renamed-${uniq()}`
      trackFolder(manga.slug)
      trackFolder(newSlug)
      const url = `${MANGA_BASE}/${manga.id}`

      await request(app)
        .patch(url)
        .set('Cookie', user.cookieHeader)
        .attach('cover', await png(), 'cover.png')
      const res = await request(app)
        .patch(url)
        .set('Cookie', user.cookieHeader)
        .send({ slug: newSlug })

      expect(res.status).toBe(200)
      expect(existsSync(coverPath(manga.slug))).toBe(false)
      expect(existsSync(coverPath(newSlug))).toBe(true)
    })

    it('does not let a user change the manga of another user', async () => {
      const owner = await loginWithPermissions('edit_manga')
      const other = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(owner.userId)

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', other.cookieHeader)
        .attach('cover', await png(), 'cover.png')

      expect(res.status).toBe(403)
      expect(existsSync(coverPath(manga.slug))).toBe(false)
    })

    it('rejects an empty request with 400', async () => {
      const user = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(user.userId)

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', user.cookieHeader)
        .send({})

      expect(res.status).toBe(400)
    })
  })
})
