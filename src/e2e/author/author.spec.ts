import { randomUUID } from 'crypto'
import request from 'supertest'
import { app } from '../../app'
import { composer } from '../../config/ormModule'
import { cacheService } from '../../config/cache'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue } from '../setup/waitForMailJob'
import {
  AUTHOR_BASE,
  createAuthor,
  createManga,
  linkAuthorToManga,
  loginAsAdmin,
  loginAsUser
} from '../helpers/author.helpers'
import { IAuthor } from '../../features/author/author.interface'
import { IAuthorManaga } from '../../features/category/authorManga.interface'
import { AuthorMangaType } from '../../../prisma/generated/prisma/enums'

const authorRepository = () => composer.getRepository<IAuthor>('Author')
const authorMangaRepository = () =>
  composer.getRepository<IAuthorManaga>('AuthorManga')

describe('Author endpoints', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  // ───────────────────────────── GET /authors ─────────────────────────────
  describe('GET /authors', () => {
    it('is public and returns an empty page when there are no authors', async () => {
      const res = await request(app).get(AUTHOR_BASE)

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('success')
      expect(res.body.data).toEqual([])
      expect(res.body.metadata).toMatchObject({
        page: 1,
        resultsNumber: 0,
        pages: 0
      })
    })

    it('returns the authors with their default fields and the total', async () => {
      await createAuthor('Eiichiro Oda')
      await createAuthor('Masashi Kishimoto')

      const res = await request(app).get(AUTHOR_BASE)

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(2)
      expect(res.body.metadata.total).toBe(2)
      expect(res.body.data[0]).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          name: expect.any(String),
          createdAt: expect.any(String),
          updatedAt: expect.any(String)
        })
      )
    })

    it('paginates with page and limit and reports the metadata', async () => {
      for (const letter of ['A', 'B', 'C', 'D', 'E']) {
        await createAuthor(`Author ${letter}`)
      }

      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ page: 2, limit: 2, sortBy: 'name', sortOrder: 'ASC' })

      expect(res.status).toBe(200)
      expect(res.body.data.map((a: { name: string }) => a.name)).toEqual([
        'Author C',
        'Author D'
      ])
      expect(res.body.metadata).toEqual({
        page: 2,
        resultsNumber: 2,
        pages: 3,
        total: 5
      })
    })

    it('accepts a limit of exactly 100', async () => {
      await authorRepository().createMany({
        data: Array.from({ length: 105 }, (_, i) => ({ name: `Author ${i}` }))
      })

      const res = await request(app).get(AUTHOR_BASE).query({ limit: 100 })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(100)
      expect(res.body.metadata).toMatchObject({
        resultsNumber: 100,
        pages: 2,
        total: 105
      })
    })

    it.each([
      ['a limit above 100', { limit: 101 }],
      ['a limit of 0', { limit: 0 }],
      ['a negative limit', { limit: -5 }],
      ['a non-integer limit', { limit: 1.5 }],
      ['a negative page', { page: -1 }],
      ['page 0 (pages start at 1)', { page: 0 }]
    ])('rejects %s with 400', async (_label, query) => {
      const res = await request(app).get(AUTHOR_BASE).query(query)

      expect(res.status).toBe(400)
    })

    it('uses a limit of 20 when none is given', async () => {
      await authorRepository().createMany({
        data: Array.from({ length: 25 }, (_, i) => ({ name: `Author ${i}` }))
      })

      const res = await request(app).get(AUTHOR_BASE)

      expect(res.body.data).toHaveLength(20)
      expect(res.body.metadata.pages).toBe(2)
    })

    it('filters by name (default eq operator)', async () => {
      await createAuthor('Eiichiro Oda')
      await createAuthor('Masashi Kishimoto')

      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ name: 'Eiichiro Oda' })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(1)
      expect(res.body.data[0].name).toBe('Eiichiro Oda')
    })

    it('filters by name with the ilike operator, case-insensitively', async () => {
      await createAuthor('Eiichiro Oda')
      await createAuthor('Masashi Kishimoto')

      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ name: '[ilike]KISHIMOTO' })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(1)
      expect(res.body.data[0].name).toBe('Masashi Kishimoto')
    })

    it('filters by id with the in operator', async () => {
      const a = await createAuthor('Author A')
      const b = await createAuthor('Author B')
      await createAuthor('Author C')

      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ id: `[in]${a.id},${b.id}` })

      expect(res.status).toBe(200)
      expect(res.body.data.map((x: { id: string }) => x.id).sort()).toEqual(
        [a.id, b.id].sort()
      )
    })

    it('ignores query parameters that the filter DTO does not declare', async () => {
      await createAuthor('Eiichiro Oda')

      const res = await request(app).get(AUTHOR_BASE).query({ unknown: 'x' })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(1)
    })

    it('sorts by a whitelisted field in both directions', async () => {
      await createAuthor('Bravo Author')
      await createAuthor('Alpha Author')
      await createAuthor('Charlie Author')

      const asc = await request(app)
        .get(AUTHOR_BASE)
        .query({ sortBy: 'name', sortOrder: 'ASC' })
      const desc = await request(app)
        .get(AUTHOR_BASE)
        .query({ sortBy: 'name', sortOrder: 'DESC' })

      const names = (res: request.Response) =>
        res.body.data.map((a: { name: string }) => a.name)

      expect(names(asc)).toEqual([
        'Alpha Author',
        'Bravo Author',
        'Charlie Author'
      ])
      expect(names(desc)).toEqual([
        'Charlie Author',
        'Bravo Author',
        'Alpha Author'
      ])
    })

    it('falls back to the default sorting when sortBy is not whitelisted', async () => {
      await createAuthor('Alpha Author')

      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ sortBy: 'password; DROP TABLE author;--' })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(1)
    })
  })

  // ───────────────────────────── POST /authors ─────────────────────────────
  describe('POST /authors', () => {
    it('rejects an unauthenticated request with 401', async () => {
      const res = await request(app)
        .post(AUTHOR_BASE)
        .send({ name: 'Eiichiro Oda' })

      expect(res.status).toBe(401)
      expect(await authorRepository().find()).toHaveLength(0)
    })

    it('rejects a user without the create_author permission with 403', async () => {
      const { cookieHeader } = await loginAsUser()

      const res = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', cookieHeader)
        .send({ name: 'Eiichiro Oda' })

      expect(res.status).toBe(403)
      expect(await authorRepository().find()).toHaveLength(0)
    })

    it('creates an author and returns 201', async () => {
      const { cookieHeader } = await loginAsAdmin()

      const res = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', cookieHeader)
        .send({ name: 'Eiichiro Oda' })

      expect(res.status).toBe(201)
      expect(res.body.status).toBe('success')
      expect(res.body.data).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          name: 'Eiichiro Oda'
        })
      )

      const saved = await authorRepository().findOneBy({
        name: 'Eiichiro Oda'
      })
      expect(saved?.id).toBe(res.body.data.id)
    })

    it('makes the new author visible in the public list', async () => {
      const { cookieHeader } = await loginAsAdmin()

      await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', cookieHeader)
        .send({ name: 'Eiichiro Oda' })

      const res = await request(app).get(AUTHOR_BASE)

      expect(res.body.data.map((a: { name: string }) => a.name)).toContain(
        'Eiichiro Oda'
      )
    })

    it.each([
      ['a missing name', {}],
      ['an empty name', { name: '' }],
      ['a name shorter than 2 characters', { name: 'O' }],
      ['a name longer than 100 characters', { name: 'a'.repeat(101) }],
      ['a name that is not a string', { name: 12345 }]
    ])('rejects %s with 400', async (_label, body) => {
      const { cookieHeader } = await loginAsAdmin()

      const res = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', cookieHeader)
        .send(body)

      expect(res.status).toBe(400)
      expect(await authorRepository().find()).toHaveLength(0)
    })

    it.each([
      ['2 characters', 'Oda'.slice(0, 2)],
      ['3 characters (a real name, "Oda")', 'Oda'],
      ['100 characters', 'a'.repeat(100)]
    ])('accepts a name of exactly %s', async (_label, name) => {
      const { cookieHeader } = await loginAsAdmin()

      const res = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', cookieHeader)
        .send({ name })

      expect(res.status).toBe(201)
    })

    it('does not let the client choose the id (mass assignment)', async () => {
      const { cookieHeader } = await loginAsAdmin()
      const forgedId = randomUUID()

      const res = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', cookieHeader)
        .send({ name: 'Eiichiro Oda', id: forgedId })

      // Either the extra property is rejected, or it is silently dropped
      if (res.status === 201) {
        expect(res.body.data.id).not.toBe(forgedId)
      } else {
        expect(res.status).toBe(400)
      }
    })
  })

  // ─────────────────────── POST /authors/:id (link to manga) ───────────────────────
  describe('POST /authors/:id', () => {
    it('rejects an unauthenticated request with 401', async () => {
      const author = await createAuthor()
      const manga = await createManga()

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .send({ mangaId: manga.id, type: AuthorMangaType.Author })

      expect(res.status).toBe(401)
    })

    it('rejects a user without the edit_author permission with 403', async () => {
      const { cookieHeader } = await loginAsUser()
      const author = await createAuthor()
      const manga = await createManga()

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .set('Cookie', cookieHeader)
        .send({ mangaId: manga.id, type: AuthorMangaType.Author })

      expect(res.status).toBe(403)
      expect(await authorMangaRepository().find()).toHaveLength(0)
    })

    it('links the author to the manga and stores the link type', async () => {
      const { cookieHeader } = await loginAsAdmin()
      const author = await createAuthor()
      const manga = await createManga()

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .set('Cookie', cookieHeader)
        .send({ mangaId: manga.id, type: AuthorMangaType.Artist })

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('success')

      const link = await authorMangaRepository().findOne({
        where: { authorId: author.id, mangaId: manga.id }
      })
      expect(link?.type).toBe(AuthorMangaType.Artist)
    })

    it.each([
      ['a missing mangaId', { type: AuthorMangaType.Author }],
      ['a missing type', { mangaId: randomUUID() }],
      [
        'a type that is not an AuthorMangaType',
        { mangaId: randomUUID(), type: 'Writer' }
      ],
      [
        'a mangaId that is not a UUID',
        { mangaId: 'not-a-uuid', type: AuthorMangaType.Author }
      ]
    ])('rejects %s with 400', async (_label, body) => {
      const { cookieHeader } = await loginAsAdmin()
      const author = await createAuthor()

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .set('Cookie', cookieHeader)
        .send(body)

      expect(res.status).toBe(400)
      expect(await authorMangaRepository().find()).toHaveLength(0)
    })

    it('rejects a manga that does not exist with 409 (foreign key)', async () => {
      const { cookieHeader } = await loginAsAdmin()
      const author = await createAuthor()

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .set('Cookie', cookieHeader)
        .send({ mangaId: randomUUID(), type: AuthorMangaType.Author })

      expect(res.status).toBe(409)
      expect(await authorMangaRepository().find()).toHaveLength(0)
    })

    it('rejects an author that does not exist with 409 (foreign key)', async () => {
      const { cookieHeader } = await loginAsAdmin()
      const manga = await createManga()

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${randomUUID()}`)
        .set('Cookie', cookieHeader)
        .send({ mangaId: manga.id, type: AuthorMangaType.Author })

      expect(res.status).toBe(409)
      expect(await authorMangaRepository().find()).toHaveLength(0)
    })

    it('rejects an author id that is not a UUID with 400', async () => {
      const { cookieHeader } = await loginAsAdmin()
      const manga = await createManga()

      const res = await request(app)
        .post(`${AUTHOR_BASE}/not-a-uuid`)
        .set('Cookie', cookieHeader)
        .send({ mangaId: manga.id, type: AuthorMangaType.Author })

      expect(res.status).toBe(400)
      expect(await authorMangaRepository().find()).toHaveLength(0)
    })

    // Needs a decision: is (authorId, mangaId, type) unique in the schema?
    it.todo('rejects linking the same author, manga and type twice')
  })

  // ──────────────────── GET /authors/:authorId/type/:type/manga ────────────────────
  describe('GET /authors/:authorId/type/:type/manga', () => {
    it('is public and returns only the manga of that author and type', async () => {
      const author = await createAuthor('Eiichiro Oda')
      const other = await createAuthor('Masashi Kishimoto')

      const written = await createManga('One Piece')
      const illustrated = await createManga('Illustrated Only')
      const foreign = await createManga('Naruto')

      await linkAuthorToManga(author.id, written.id, AuthorMangaType.Author)
      await linkAuthorToManga(author.id, illustrated.id, AuthorMangaType.Artist)
      await linkAuthorToManga(other.id, foreign.id, AuthorMangaType.Author)

      const res = await request(app).get(
        `${AUTHOR_BASE}/${author.id}/type/${AuthorMangaType.Author}/manga`
      )

      expect(res.status).toBe(200)
      expect(res.body.data.map((m: { title: string }) => m.title)).toEqual([
        'One Piece'
      ])
      expect(res.body.metadata.total).toBe(1)
    })

    it('returns the manga of the other type when asked for it', async () => {
      const author = await createAuthor()
      const written = await createManga('Written')
      const illustrated = await createManga('Illustrated')

      await linkAuthorToManga(author.id, written.id, AuthorMangaType.Author)
      await linkAuthorToManga(author.id, illustrated.id, AuthorMangaType.Artist)

      const res = await request(app).get(
        `${AUTHOR_BASE}/${author.id}/type/${AuthorMangaType.Artist}/manga`
      )

      expect(res.status).toBe(200)
      expect(res.body.data.map((m: { title: string }) => m.title)).toEqual([
        'Illustrated'
      ])
    })

    it('paginates the manga of an author', async () => {
      const author = await createAuthor()

      for (let i = 1; i <= 3; i++) {
        const manga = await createManga(`Manga ${i}`)
        await linkAuthorToManga(author.id, manga.id, AuthorMangaType.Author)
      }

      const res = await request(app)
        .get(`${AUTHOR_BASE}/${author.id}/type/${AuthorMangaType.Author}/manga`)
        .query({ page: 2, limit: 2 })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(1)
      expect(res.body.metadata).toMatchObject({
        page: 2,
        resultsNumber: 1,
        pages: 2,
        total: 3
      })
    })

    it('rejects a limit above 100 with 400', async () => {
      const author = await createAuthor()

      const res = await request(app)
        .get(`${AUTHOR_BASE}/${author.id}/type/${AuthorMangaType.Author}/manga`)
        .query({ limit: 101 })

      expect(res.status).toBe(400)
    })

    it('returns an empty page for an author without manga', async () => {
      const author = await createAuthor()

      const res = await request(app).get(
        `${AUTHOR_BASE}/${author.id}/type/${AuthorMangaType.Author}/manga`
      )

      expect(res.status).toBe(200)
      expect(res.body.data).toEqual([])
      expect(res.body.metadata.total).toBe(0)
    })

    it('rejects a type that is not an AuthorMangaType with 400', async () => {
      const author = await createAuthor()

      const res = await request(app).get(
        `${AUTHOR_BASE}/${author.id}/type/Writer/manga`
      )

      expect(res.status).toBe(400)
    })

    it('rejects an author id that is not a UUID with 400', async () => {
      const res = await request(app).get(
        `${AUTHOR_BASE}/not-a-uuid/type/${AuthorMangaType.Author}/manga`
      )

      expect(res.status).toBe(400)
    })
  })

  // ───────────────────────── GET /authors with the cache on ─────────────────────────
  // Requires `AuthorService` to declare a `cachePolicy` (see the delivery message).
  // The cache is off by default in e2e; resetDatabase() also flushes it.
  describe('GET /authors with the cache on', () => {
    beforeAll(() => cacheService.setEnabled(true))
    afterAll(() => cacheService.setEnabled(false))

    it('serves the second identical read from the cache', async () => {
      await createAuthor('Cached Author')
      const first = await request(app).get(AUTHOR_BASE)
      expect(first.body.data).toHaveLength(1)

      // A write that bypasses the services does not invalidate the cache,
      // so only a cached read can still return a single author.
      await createAuthor('Hidden By Cache')
      const second = await request(app).get(AUTHOR_BASE)

      expect(second.status).toBe(200)
      expect(second.body.data).toHaveLength(1)
      expect(second.body.metadata.total).toBe(1)
    })

    it('shows the new author after a create through the API (invalidation)', async () => {
      const { cookieHeader } = await loginAsAdmin()
      await createAuthor('Existing Author')

      const before = await request(app).get(AUTHOR_BASE)
      expect(before.body.data).toHaveLength(1)

      const created = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', cookieHeader)
        .send({ name: 'Brand New Author' })
      expect(created.status).toBe(201)

      const after = await request(app).get(AUTHOR_BASE)

      expect(after.body.data.map((a: { name: string }) => a.name)).toEqual(
        expect.arrayContaining(['Existing Author', 'Brand New Author'])
      )
      expect(after.body.metadata.total).toBe(2)
    })

    it('keeps a separate entry per query (a filter is not answered with the cached full list)', async () => {
      await createAuthor('Eiichiro Oda')
      await createAuthor('Masashi Kishimoto')

      const all = await request(app).get(AUTHOR_BASE)
      const filtered = await request(app)
        .get(AUTHOR_BASE)
        .query({ name: 'Eiichiro Oda' })

      expect(all.body.data).toHaveLength(2)
      expect(filtered.body.data).toHaveLength(1)
      expect(filtered.body.data[0].name).toBe('Eiichiro Oda')
    })
  })

  // ───────────── GET /authors/:authorId/type/:type/manga with the cache on ─────────────
  describe('GET /authors/:authorId/type/:type/manga with the cache on', () => {
    beforeAll(() => cacheService.setEnabled(true))
    afterAll(() => cacheService.setEnabled(false))

    const mangaUrl = (
      authorId: string,
      type: AuthorMangaType = AuthorMangaType.Author
    ) => `${AUTHOR_BASE}/${authorId}/type/${type}/manga`

    it('serves the second identical read from the cache', async () => {
      const author = await createAuthor()
      const first = await createManga('First')
      await linkAuthorToManga(author.id, first.id, AuthorMangaType.Author)

      const before = await request(app).get(mangaUrl(author.id))
      expect(before.body.data).toHaveLength(1)

      // Written outside the services: it does not invalidate the cache
      const second = await createManga('Second')
      await linkAuthorToManga(author.id, second.id, AuthorMangaType.Author)

      const after = await request(app).get(mangaUrl(author.id))

      expect(after.body.data).toHaveLength(1)
      expect(after.body.metadata.total).toBe(1)
    })

    it('does not mix up the pages of the same author (the key must include pagination)', async () => {
      const author = await createAuthor()
      for (let i = 1; i <= 3; i++) {
        const manga = await createManga(`Manga ${i}`)
        await linkAuthorToManga(author.id, manga.id, AuthorMangaType.Author)
      }

      const page1 = await request(app)
        .get(mangaUrl(author.id))
        .query({ page: 1, limit: 2 })
      const page2 = await request(app)
        .get(mangaUrl(author.id))
        .query({ page: 2, limit: 2 })

      expect(page1.body.data).toHaveLength(2)
      expect(page2.body.data).toHaveLength(1)
      expect(page2.body.metadata.page).toBe(2)
    })

    it('keeps the two link types apart', async () => {
      const author = await createAuthor()
      const written = await createManga('Written')
      const illustrated = await createManga('Illustrated')
      await linkAuthorToManga(author.id, written.id, AuthorMangaType.Author)
      await linkAuthorToManga(author.id, illustrated.id, AuthorMangaType.Artist)

      const asAuthor = await request(app).get(mangaUrl(author.id))
      const asArtist = await request(app).get(
        mangaUrl(author.id, AuthorMangaType.Artist)
      )

      expect(asAuthor.body.data[0].title).toBe('Written')
      expect(asArtist.body.data[0].title).toBe('Illustrated')
    })

    it('shows a manga linked through the API on the next read (invalidation)', async () => {
      const { cookieHeader } = await loginAsAdmin()
      const author = await createAuthor()
      const first = await createManga('First')
      await linkAuthorToManga(author.id, first.id, AuthorMangaType.Author)

      const before = await request(app).get(mangaUrl(author.id))
      expect(before.body.data).toHaveLength(1)

      const second = await createManga('Second')
      const link = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .set('Cookie', cookieHeader)
        .send({ mangaId: second.id, type: AuthorMangaType.Author })
      expect(link.status).toBe(200)

      const after = await request(app).get(mangaUrl(author.id))

      expect(after.body.data).toHaveLength(2)
      expect(after.body.metadata.total).toBe(2)
    })
  })
})
