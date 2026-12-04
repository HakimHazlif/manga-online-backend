import { randomUUID } from 'crypto'
import request from 'supertest'
import { app } from '../../app'
import { cacheService } from '../../config/cache'
import {
  loginAsSeedAdmin,
  loginAsSeedRegularUser
} from '../helpers/auth.helpers'
import {
  AUTHOR_BASE,
  authorMangaRepository,
  authorRepository,
  createAuthor,
  createManga,
  linkAuthorToManga
} from '../helpers/author.helpers'
import {
  countRows,
  runCleanups,
  trackCreated,
  uniq
} from '../helpers/db.helpers'
import {
  SEED_COUNTS,
  SEED_HOT_SPOTS,
  authorName,
  seedId
} from '../../seed/e2e/seed.constants'
import { AuthorMangaType } from '../../../prisma/generated/prisma'
import { IManga } from '../../features/manga/manga.interface'

/**
 * Runs against the seeded database (npm run e2e:prepare):
 * 60 authors, 60 manga, and author #1 linked as Author to every manga.
 * Every test that creates a row removes it in afterEach (runCleanups).
 */

const TOTAL_AUTHORS = SEED_COUNTS.authors
const TOTAL_MANGA = SEED_COUNTS.mangas

const pagesOf = (total: number, limit: number) => Math.ceil(total / limit)
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)
const names = (res: request.Response) =>
  res.body.data.map((a: { name: string }) => a.name)

describe('Author endpoints', () => {
  let adminCookie: string
  let userCookie: string

  beforeAll(async () => {
    adminCookie = (await loginAsSeedAdmin()).cookieHeader
    userCookie = (await loginAsSeedRegularUser()).cookieHeader
  })

  afterEach(runCleanups)

  // ───────────────────────────── GET /authors ─────────────────────────────
  describe('GET /authors', () => {
    it('is public and returns the first page of the seeded authors', async () => {
      const res = await request(app).get(AUTHOR_BASE)

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('success')
      expect(res.body.data).toHaveLength(20)
      expect(res.body.metadata).toEqual({
        page: 1,
        resultsNumber: 20,
        pages: pagesOf(TOTAL_AUTHORS, 20),
        total: TOTAL_AUTHORS
      })
    })

    it('returns the authors with their default fields and the total', async () => {
      const res = await request(app).get(AUTHOR_BASE)

      expect(res.status).toBe(200)
      expect(res.body.metadata.total).toBe(TOTAL_AUTHORS)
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
      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ page: 2, limit: 7, sortBy: 'name', sortOrder: 'ASC' })

      expect(res.status).toBe(200)
      expect(names(res)).toEqual(range(8, 14).map(authorName))
      expect(res.body.metadata).toEqual({
        page: 2,
        resultsNumber: 7,
        pages: pagesOf(TOTAL_AUTHORS, 7),
        total: TOTAL_AUTHORS
      })
    })

    it('returns the remaining rows on the last page', async () => {
      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ page: 3, limit: 25 })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(TOTAL_AUTHORS - 50)
      expect(res.body.metadata.page).toBe(3)
    })

    it('accepts a limit of exactly 100 (all seeded authors fit in one page)', async () => {
      const res = await request(app).get(AUTHOR_BASE).query({ limit: 100 })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(TOTAL_AUTHORS)
      expect(res.body.metadata).toMatchObject({
        resultsNumber: TOTAL_AUTHORS,
        pages: 1,
        total: TOTAL_AUTHORS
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
      const res = await request(app).get(AUTHOR_BASE)

      expect(res.body.data).toHaveLength(20)
      expect(res.body.metadata.pages).toBe(pagesOf(TOTAL_AUTHORS, 20))
    })

    it('filters by name (default eq operator)', async () => {
      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ name: authorName(1) })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(1)
      expect(res.body.data[0].name).toBe(authorName(1))
    })

    // Filters are plain equality conditions: there is no operator syntax.
    it('matches the name exactly: a partial name finds nothing', async () => {
      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ name: 'Seed Author' })

      expect(res.status).toBe(200)
      expect(res.body.data).toEqual([])
      expect(res.body.metadata.total).toBe(0)
    })

    it('id query is sanitized from filters', async () => {
      const a = seedId('author', 1)
      const b = seedId('author', 2)

      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ id: `[in]${a},${b}` })

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBeGreaterThan(2)
    })

    it.todo('rejects a repeated filter (?name=a&name=b) with 400')

    it('ignores query parameters that the filter DTO does not declare', async () => {
      const res = await request(app).get(AUTHOR_BASE).query({ unknown: 'x' })

      expect(res.status).toBe(200)
      expect(res.body.metadata.total).toBe(TOTAL_AUTHORS)
    })

    it('sorts by a whitelisted field in both directions', async () => {
      const asc = await request(app)
        .get(AUTHOR_BASE)
        .query({ sortBy: 'name', sortOrder: 'ASC', limit: 3 })
      const desc = await request(app)
        .get(AUTHOR_BASE)
        .query({ sortBy: 'name', sortOrder: 'DESC', limit: 3 })

      expect(names(asc)).toEqual(range(1, 3).map(authorName))
      expect(names(desc)).toEqual(
        [TOTAL_AUTHORS, TOTAL_AUTHORS - 1, TOTAL_AUTHORS - 2].map(authorName)
      )
    })

    it('falls back to the default sorting (newest first) when sortBy is not whitelisted', async () => {
      const res = await request(app)
        .get(AUTHOR_BASE)
        .query({ sortBy: 'password; DROP TABLE author;--' })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(20)
      expect(res.body.data[0].name).toBe(authorName(TOTAL_AUTHORS))
    })
  })

  // ───────────────────────────── POST /authors ─────────────────────────────
  // The route must use restrictTo('add_author'): the seed grants the Admin role
  // the permissions listed in PERMISSION_ACTIONS (there is no create_author).
  describe('POST /authors', () => {
    it('rejects an unauthenticated request with 401', async () => {
      const before = await countRows(authorRepository())

      const res = await request(app)
        .post(AUTHOR_BASE)
        .send({ name: `Created Author ${uniq()}` })

      trackCreated(authorRepository(), res)
      expect(res.status).toBe(401)
      expect(await countRows(authorRepository())).toBe(before)
    })

    it('rejects a user without the add_author permission with 403', async () => {
      const before = await countRows(authorRepository())

      const res = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', userCookie)
        .send({ name: `Created Author ${uniq()}` })

      trackCreated(authorRepository(), res)
      expect(res.status).toBe(403)
      expect(await countRows(authorRepository())).toBe(before)
    })

    it('creates an author and returns 201', async () => {
      const name = `Created Author ${uniq()}`

      const res = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', adminCookie)
        .send({ name })
      trackCreated(authorRepository(), res)

      expect(res.status).toBe(201)
      expect(res.body.status).toBe('success')
      expect(res.body.data).toEqual(
        expect.objectContaining({ id: expect.any(String), name })
      )

      const saved = await authorRepository().findOneBy({ name })
      expect(saved?.id).toBe(res.body.data.id)
    })

    it('makes the new author visible in the public list', async () => {
      const name = `Created Author ${uniq()}`

      const created = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', adminCookie)
        .send({ name })
      trackCreated(authorRepository(), created)

      const res = await request(app).get(AUTHOR_BASE).query({ name })

      expect(res.body.data.map((a: { name: string }) => a.name)).toEqual([name])
    })

    it.each([
      ['a missing name', {}],
      ['an empty name', { name: '' }],
      ['a name shorter than 2 characters', { name: 'O' }],
      ['a name longer than 100 characters', { name: 'a'.repeat(101) }],
      ['a name that is not a string', { name: 12345 }]
    ])('rejects %s with 400', async (_label, body) => {
      const before = await countRows(authorRepository())

      const res = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', adminCookie)
        .send(body)
      trackCreated(authorRepository(), res)

      expect(res.status).toBe(400)
      expect(await countRows(authorRepository())).toBe(before)
    })

    it.each([
      ['2 characters', 'Od'],
      ['3 characters (a real name, "Oda")', 'Oda'],
      ['100 characters', 'a'.repeat(100)]
    ])('accepts a name of exactly %s', async (_label, name) => {
      const res = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', adminCookie)
        .send({ name })
      trackCreated(authorRepository(), res)

      expect(res.status).toBe(201)
    })

    it('does not let the client choose the id (mass assignment)', async () => {
      const forgedId = randomUUID()

      const res = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', adminCookie)
        .send({ name: `Created Author ${uniq()}`, id: forgedId })
      trackCreated(authorRepository(), res)

      // Either the extra property is rejected, or it is silently dropped
      if (res.status === 201) {
        expect(res.body.data.id).not.toBe(forgedId)
      } else {
        expect(res.status).toBe(400)
      }
    })
  })

  // ─────────────────────── POST /authors/:id (link to manga) ───────────────────────
  // ASSUMPTION: the route uses restrictTo('edit_author').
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
      const author = await createAuthor()
      const manga = await createManga()
      const before = await countRows(authorMangaRepository())

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .set('Cookie', userCookie)
        .send({ mangaId: manga.id, type: AuthorMangaType.Author })

      expect(res.status).toBe(403)
      expect(await countRows(authorMangaRepository())).toBe(before)
    })

    it('links the author to the manga and stores the link type', async () => {
      const author = await createAuthor()
      const manga = await createManga()

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .set('Cookie', adminCookie)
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
      const author = await createAuthor()
      const before = await countRows(authorMangaRepository())

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .set('Cookie', adminCookie)
        .send(body)

      expect(res.status).toBe(400)
      expect(await countRows(authorMangaRepository())).toBe(before)
    })

    it('rejects a manga that does not exist with 409 (foreign key)', async () => {
      const author = await createAuthor()
      const before = await countRows(authorMangaRepository())

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .set('Cookie', adminCookie)
        .send({ mangaId: randomUUID(), type: AuthorMangaType.Author })

      expect(res.status).toBe(409)
      expect(await countRows(authorMangaRepository())).toBe(before)
    })

    it('rejects an author that does not exist with 409 (foreign key)', async () => {
      const manga = await createManga()
      const before = await countRows(authorMangaRepository())

      const res = await request(app)
        .post(`${AUTHOR_BASE}/${randomUUID()}`)
        .set('Cookie', adminCookie)
        .send({ mangaId: manga.id, type: AuthorMangaType.Author })

      expect(res.status).toBe(409)
      expect(await countRows(authorMangaRepository())).toBe(before)
    })

    it('rejects an author id that is not a UUID with 400', async () => {
      const manga = await createManga()
      const before = await countRows(authorMangaRepository())

      const res = await request(app)
        .post(`${AUTHOR_BASE}/not-a-uuid`)
        .set('Cookie', adminCookie)
        .send({ mangaId: manga.id, type: AuthorMangaType.Author })

      expect(res.status).toBe(400)
      expect(await countRows(authorMangaRepository())).toBe(before)
    })

    // Needs a decision: is (authorId, mangaId, type) unique in the schema?
    it.todo('rejects linking the same author, manga and type twice')
  })

  // ──────────────────── GET /authors/:authorId/type/:type/manga ────────────────────
  describe('GET /authors/:authorId/type/:type/manga', () => {
    const mangaUrl = (
      authorId: string,
      type: AuthorMangaType = AuthorMangaType.Author
    ) => `${AUTHOR_BASE}/${authorId}/type/${type}/manga`

    it('is public and returns only the manga of that author and type', async () => {
      const author = await createAuthor()
      const other = await createAuthor()

      const written = await createManga('Written Manga')
      const illustrated = await createManga('Illustrated Only')
      const foreign = await createManga('Foreign Manga')

      await linkAuthorToManga(author.id, written.id, AuthorMangaType.Author)
      await linkAuthorToManga(author.id, illustrated.id, AuthorMangaType.Artist)
      await linkAuthorToManga(other.id, foreign.id, AuthorMangaType.Author)

      const res = await request(app).get(mangaUrl(author.id))

      expect(res.status).toBe(200)
      expect(res.body.data.map((m: IManga) => m.name)).toEqual([
        'Written Manga'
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
        mangaUrl(author.id, AuthorMangaType.Artist)
      )

      expect(res.status).toBe(200)
      expect(res.body.data.map((m: IManga) => m.name)).toEqual(['Illustrated'])
    })

    it('paginates the manga of the seeded author that has all of them', async () => {
      const res = await request(app).get(
        mangaUrl(SEED_HOT_SPOTS.authorWithAllManga)
      )

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(20)
      expect(res.body.metadata).toEqual({
        page: 1,
        resultsNumber: 20,
        pages: pagesOf(TOTAL_MANGA, 20),
        total: TOTAL_MANGA
      })
    })

    it('returns the remaining manga on the last page', async () => {
      const res = await request(app)
        .get(mangaUrl(SEED_HOT_SPOTS.authorWithAllManga))
        .query({ page: 3, limit: 25 })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(TOTAL_MANGA - 50)
      expect(res.body.metadata).toMatchObject({
        page: 3,
        resultsNumber: TOTAL_MANGA - 50,
        pages: 3,
        total: TOTAL_MANGA
      })
    })

    it('counts only the links of the requested type (seeded author #1 is the Artist of one manga)', async () => {
      const res = await request(app).get(
        mangaUrl(SEED_HOT_SPOTS.authorWithAllManga, AuthorMangaType.Artist)
      )

      expect(res.status).toBe(200)
      expect(res.body.metadata.total).toBe(1)
    })

    it('rejects a limit above 100 with 400', async () => {
      const res = await request(app)
        .get(mangaUrl(SEED_HOT_SPOTS.authorWithAllManga))
        .query({ limit: 101 })

      expect(res.status).toBe(400)
    })

    it('returns an empty page for an author without manga', async () => {
      const author = await createAuthor()

      const res = await request(app).get(mangaUrl(author.id))

      expect(res.status).toBe(200)
      expect(res.body.data).toEqual([])
      expect(res.body.metadata.total).toBe(0)
    })

    it('rejects a type that is not an AuthorMangaType with 400', async () => {
      const res = await request(app).get(
        `${AUTHOR_BASE}/${SEED_HOT_SPOTS.authorWithAllManga}/type/Writer/manga`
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
  // Requires `AuthorService` to declare a `cachePolicy`. The seed and the helpers
  // write outside the services, so they never invalidate the cache: flush it
  // before every test and when the block ends.
  describe('GET /authors with the cache on', () => {
    beforeAll(() => cacheService.setEnabled(true))
    beforeEach(() => cacheService.flush())
    afterAll(async () => {
      await cacheService.flush()
      cacheService.setEnabled(false)
    })

    it('serves the second identical read from the cache', async () => {
      const first = await request(app).get(AUTHOR_BASE)
      expect(first.body.metadata.total).toBe(TOTAL_AUTHORS)

      // A write that bypasses the services does not invalidate the cache,
      // so only a cached read can still report the old total.
      await createAuthor()
      const second = await request(app).get(AUTHOR_BASE)

      expect(second.status).toBe(200)
      expect(second.body.metadata.total).toBe(TOTAL_AUTHORS)
    })

    it('shows the new author after a create through the API (invalidation)', async () => {
      const name = `Created Author ${uniq()}`

      const before = await request(app).get(AUTHOR_BASE).query({ limit: 100 })
      expect(before.body.data).toHaveLength(TOTAL_AUTHORS)

      const created = await request(app)
        .post(AUTHOR_BASE)
        .set('Cookie', adminCookie)
        .send({ name })
      trackCreated(authorRepository(), created)
      expect(created.status).toBe(201)

      const after = await request(app).get(AUTHOR_BASE).query({ limit: 100 })

      expect(names(after)).toContain(name)
      expect(after.body.metadata.total).toBe(TOTAL_AUTHORS + 1)
    })

    it('keeps a separate entry per query (a filter is not answered with the cached full list)', async () => {
      const all = await request(app).get(AUTHOR_BASE).query({ limit: 100 })
      const filtered = await request(app)
        .get(AUTHOR_BASE)
        .query({ name: authorName(1) })

      expect(all.body.data).toHaveLength(TOTAL_AUTHORS)
      expect(filtered.body.data).toHaveLength(1)
      expect(filtered.body.data[0].name).toBe(authorName(1))
    })
  })

  // ───────────── GET /authors/:authorId/type/:type/manga with the cache on ─────────────
  describe('GET /authors/:authorId/type/:type/manga with the cache on', () => {
    beforeAll(() => cacheService.setEnabled(true))
    beforeEach(() => cacheService.flush())
    afterAll(async () => {
      await cacheService.flush()
      cacheService.setEnabled(false)
    })

    const mangaUrl = (
      authorId: string,
      type: AuthorMangaType = AuthorMangaType.Author
    ) => `${AUTHOR_BASE}/${authorId}/type/${type}/manga`

    it('serves the second identical read from the cache', async () => {
      const author = await createAuthor()
      const first = await createManga()
      await linkAuthorToManga(author.id, first.id, AuthorMangaType.Author)

      const before = await request(app).get(mangaUrl(author.id))
      expect(before.body.data).toHaveLength(1)

      // Written outside the services: it does not invalidate the cache
      const second = await createManga()
      await linkAuthorToManga(author.id, second.id, AuthorMangaType.Author)

      const after = await request(app).get(mangaUrl(author.id))

      expect(after.body.data).toHaveLength(1)
      expect(after.body.metadata.total).toBe(1)
    })

    it('does not mix up the pages of the same author (the key must include pagination)', async () => {
      const url = mangaUrl(SEED_HOT_SPOTS.authorWithAllManga)

      const page1 = await request(app).get(url).query({ page: 1, limit: 25 })
      const page2 = await request(app).get(url).query({ page: 2, limit: 25 })
      const page3 = await request(app).get(url).query({ page: 3, limit: 25 })

      expect(page1.body.data).toHaveLength(25)
      expect(page2.body.data).toHaveLength(25)
      expect(page3.body.data).toHaveLength(TOTAL_MANGA - 50)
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

      expect(asAuthor.body.data[0].name).toBe('Written')
      expect(asArtist.body.data[0].name).toBe('Illustrated')
    })

    it('shows a manga linked through the API on the next read (invalidation)', async () => {
      const author = await createAuthor()
      const first = await createManga()
      await linkAuthorToManga(author.id, first.id, AuthorMangaType.Author)

      const before = await request(app).get(mangaUrl(author.id))
      expect(before.body.data).toHaveLength(1)

      const second = await createManga()
      const link = await request(app)
        .post(`${AUTHOR_BASE}/${author.id}`)
        .set('Cookie', adminCookie)
        .send({ mangaId: second.id, type: AuthorMangaType.Author })
      expect(link.status).toBe(200)

      const after = await request(app).get(mangaUrl(author.id))

      expect(after.body.data).toHaveLength(2)
      expect(after.body.metadata.total).toBe(2)
    })
  })
})
