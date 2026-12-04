import request from 'supertest'
import { randomUUID } from 'crypto'
import { app } from '../../app'
import { viewCounter } from '../../config/cache'
import { clearMailQueue } from '../setup/waitForMailJob'
import {
  CHAPTER_BASE,
  chapterRepository,
  createChapter,
  createChapters,
  createMangaFor,
  createPage,
  createUserId,
  uniq
} from '../helpers/chapter.helpers'

type Row = Record<string, unknown>

const pick = (res: request.Response, field: string) =>
  res.body.data.map((row: Row) => row[field])

/** A manga and its owner. Every test gets its own, so tests never depend on each other's rows. */
async function setup() {
  const userId = await createUserId()
  const manga = await createMangaFor(userId)

  return { userId, mangaId: manga.id }
}

describe('Chapter read endpoints', () => {
  beforeEach(async () => {
    await clearMailQueue()
  })

  // ───────────────────────────── GET /chapters ─────────────────────────────
  describe('GET /chapters', () => {
    it('is public and returns an empty page for a manga without chapters', async () => {
      const { mangaId } = await setup()

      const res = await request(app).get(CHAPTER_BASE).query({ mangaId })

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('success')
      expect(res.body.data).toEqual([])
      expect(res.body.metadata).toMatchObject({
        page: 1,
        resultsNumber: 0,
        pages: 0,
        total: 0
      })
    })

    it('returns the default fields', async () => {
      const { mangaId, userId } = await setup()
      await createChapter({
        mangaId,
        userId,
        slug: 'first-chapter',
        name: 'First chapter',
        number: 1,
        volume: 2
      })

      const res = await request(app).get(CHAPTER_BASE).query({ mangaId })

      expect(res.status).toBe(200)
      expect(res.body.data[0]).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          slug: 'first-chapter',
          name: 'First chapter',
          number: 1,
          volume: 2,
          views: 0,
          mangaId,
          userId,
          createdAt: expect.any(String),
          updatedAt: expect.any(String)
        })
      )
    })

    it('does not return the pages of a chapter in the list', async () => {
      const { mangaId, userId } = await setup()
      const chapter = await createChapter({ mangaId, userId })
      await createPage(chapter.id)

      const res = await request(app).get(CHAPTER_BASE).query({ mangaId })

      expect(res.body.data[0]).not.toHaveProperty('pages')
    })

    describe('pagination (55 chapters)', () => {
      let mangaId: string

      beforeAll(async () => {
        const owner = await setup()
        mangaId = owner.mangaId
        await createChapters(owner.mangaId, owner.userId, 55)
      })

      it('uses a limit of 20 when none is given', async () => {
        const res = await request(app).get(CHAPTER_BASE).query({ mangaId })

        expect(res.status).toBe(200)
        expect(res.body.data).toHaveLength(20)
        expect(res.body.metadata).toEqual({
          page: 1,
          resultsNumber: 20,
          pages: 3,
          total: 55
        })
      })

      it('returns the last, partial page', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, page: 3 })

        expect(res.body.data).toHaveLength(15)
        expect(res.body.metadata).toEqual({
          page: 3,
          resultsNumber: 15,
          pages: 3,
          total: 55
        })
      })

      it('returns an empty page beyond the last one', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, page: 4 })

        expect(res.status).toBe(200)
        expect(res.body.data).toEqual([])
      })

      it('accepts a limit of exactly 100', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, limit: 100 })

        expect(res.status).toBe(200)
        expect(res.body.data).toHaveLength(55)
        expect(res.body.metadata.pages).toBe(1)
      })

      it('does not repeat a chapter across pages', async () => {
        const query = { mangaId, limit: 20, sortBy: 'number', sortOrder: 'ASC' }
        const pages = await Promise.all(
          [1, 2, 3].map((page) =>
            request(app)
              .get(CHAPTER_BASE)
              .query({ ...query, page })
          )
        )

        const ids = pages.flatMap((res) => pick(res, 'id'))

        expect(ids).toHaveLength(55)
        expect(new Set(ids).size).toBe(55)
      })

      it.each([
        ['a limit above 100', { limit: 101 }],
        ['a limit of 0', { limit: 0 }],
        ['a negative limit', { limit: -5 }],
        ['a non-integer limit', { limit: 1.5 }],
        ['a text limit', { limit: 'many' }],
        ['page 0 (pages start at 1)', { page: 0 }],
        ['a negative page', { page: -1 }]
      ])('rejects %s with 400', async (_label, query) => {
        const res = await request(app).get(CHAPTER_BASE).query(query)

        expect(res.status).toBe(400)
        expect(res.body.status).toBe('fail')
      })
    })

    describe('filters', () => {
      it('filters by mangaId and ignores the chapters of other manga', async () => {
        const first = await setup()
        const second = await setup()
        const mine = await createChapter({ ...first })
        await createChapter({ ...second })

        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId: first.mangaId })

        expect(pick(res, 'id')).toEqual([mine.id])
      })

      it('filters by userId', async () => {
        const { mangaId, userId } = await setup()
        const otherUserId = await createUserId()
        const mine = await createChapter({ mangaId, userId })
        await createChapter({ mangaId, userId: otherUserId })

        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, userId })

        expect(pick(res, 'id')).toEqual([mine.id])
      })

      it.each([
        ['name', { name: 'Exact name' }],
        ['slug', { slug: 'exact-slug' }],
        ['number (a decimal)', { number: 10.5 }],
        ['volume', { volume: 4 }]
      ])('filters by %s (equality)', async (_label, values) => {
        const { mangaId, userId } = await setup()
        const target = await createChapter({ mangaId, userId, ...values })
        await createChapter({ mangaId, userId, slug: 'other-slug', number: 99 })

        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, ...values })

        expect(res.status).toBe(200)
        expect(pick(res, 'id')).toEqual([target.id])
      })

      it('combines several filters with AND', async () => {
        const { mangaId, userId } = await setup()
        const target = await createChapter({
          mangaId,
          userId,
          name: 'Both',
          number: 5
        })
        await createChapter({ mangaId, userId, name: 'Both', number: 6 })
        await createChapter({ mangaId, userId, name: 'Other', number: 5 })

        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, name: 'Both', number: 5 })

        expect(pick(res, 'id')).toEqual([target.id])
      })

      it('ignores query parameters that the DTO does not declare', async () => {
        const { mangaId, userId } = await setup()
        await createChapter({ mangaId, userId })

        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, unknown: 'x', password: 'x' })

        expect(res.status).toBe(200)
        expect(res.body.data).toHaveLength(1)
      })

      it.each([
        ['a mangaId that is not a UUID', { mangaId: 'not-a-uuid' }],
        ['a userId that is not a UUID', { userId: 'not-a-uuid' }],
        ['a slug with uppercase letters', { slug: 'Bad Slug' }],
        ['a number that is not a number', { number: 'abc' }],
        ['a volume that is not an integer', { volume: 1.5 }],
        ['a volume that is not a number', { volume: 'abc' }]
      ])('rejects %s with 400', async (_label, query) => {
        const res = await request(app).get(CHAPTER_BASE).query(query)

        expect(res.status).toBe(400)
        expect(res.body.status).toBe('fail')
      })
    })

    describe('views range (viewsMin and viewsMax)', () => {
      let mangaId: string

      beforeAll(async () => {
        const owner = await setup()
        mangaId = owner.mangaId

        for (const views of [0, 5, 10, 20])
          await createChapter({
            mangaId,
            userId: owner.userId,
            slug: `views-${views}`,
            views
          })
      })

      const viewsOf = (res: request.Response) =>
        (pick(res, 'views') as number[]).sort((a, b) => a - b)

      it('includes both bounds', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, viewsMin: 5, viewsMax: 10 })

        expect(res.status).toBe(200)
        expect(viewsOf(res)).toEqual([5, 10])
      })

      it('accepts only a lower bound', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, viewsMin: 10 })

        expect(viewsOf(res)).toEqual([10, 20])
      })

      it('accepts only an upper bound', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, viewsMax: 5 })

        expect(viewsOf(res)).toEqual([0, 5])
      })

      it('treats 0 as a real bound', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, viewsMin: 0, viewsMax: 0 })

        expect(viewsOf(res)).toEqual([0])
      })

      it('returns an empty page when nothing is in the range', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, viewsMin: 11, viewsMax: 19 })

        expect(res.status).toBe(200)
        expect(res.body.data).toEqual([])
      })

      it('rejects a lower bound greater than the upper bound with 400', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, viewsMin: 10, viewsMax: 5 })

        expect(res.status).toBe(400)
      })

      it.each([
        ['a negative viewsMin', { viewsMin: -1 }],
        ['a negative viewsMax', { viewsMax: -1 }],
        ['a decimal viewsMin', { viewsMin: 1.5 }],
        ['a text viewsMax', { viewsMax: 'many' }]
      ])('rejects %s with 400', async (_label, query) => {
        const res = await request(app).get(CHAPTER_BASE).query(query)

        expect(res.status).toBe(400)
      })
    })

    describe('date range (createdAfter and createdBefore)', () => {
      let mangaId: string

      beforeAll(async () => {
        const owner = await setup()
        mangaId = owner.mangaId

        for (const year of [2020, 2021, 2022])
          await createChapter({
            mangaId,
            userId: owner.userId,
            slug: `year-${year}`,
            createdAt: new Date(`${year}-01-01T00:00:00.000Z`)
          })
      })

      const slugsOf = (res: request.Response) =>
        (pick(res, 'slug') as string[]).sort()

      it('returns the chapters between the two dates', async () => {
        const res = await request(app).get(CHAPTER_BASE).query({
          mangaId,
          createdAfter: '2020-06-01',
          createdBefore: '2021-06-01'
        })

        expect(res.status).toBe(200)
        expect(slugsOf(res)).toEqual(['year-2021'])
      })

      it('accepts only createdAfter', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, createdAfter: '2020-06-01' })

        expect(slugsOf(res)).toEqual(['year-2021', 'year-2022'])
      })

      it('accepts only createdBefore', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, createdBefore: '2021-06-01' })

        expect(slugsOf(res)).toEqual(['year-2020', 'year-2021'])
      })

      it('rejects createdAfter later than createdBefore with 400', async () => {
        const res = await request(app).get(CHAPTER_BASE).query({
          mangaId,
          createdAfter: '2022-01-01',
          createdBefore: '2020-01-01'
        })

        expect(res.status).toBe(400)
      })

      it.each([
        ['an invalid createdAfter', { createdAfter: 'abc' }],
        ['an invalid createdBefore', { createdBefore: 'not-a-date' }],
        ['an invalid updatedAfter', { updatedAfter: '2021-99-99' }]
      ])('rejects %s with 400, not 500', async (_label, query) => {
        const res = await request(app).get(CHAPTER_BASE).query(query)

        expect(res.status).toBe(400)
      })
    })

    describe('sorting', () => {
      let mangaId: string

      beforeAll(async () => {
        const owner = await setup()
        mangaId = owner.mangaId

        // Created oldest first, so createdAt DESC returns the last one first
        for (const [i, number] of [10, 2, 1, 10.5].entries())
          await createChapter({
            mangaId,
            userId: owner.userId,
            slug: `sorted-${i}`,
            number,
            views: number * 10,
            createdAt: new Date(`2020-01-0${i + 1}T00:00:00.000Z`)
          })
      })

      it('sorts numbers as numbers, not as text (1, 2, 10, 10.5)', async () => {
        const asc = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, sortBy: 'number', sortOrder: 'ASC' })
        const desc = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, sortBy: 'number', sortOrder: 'DESC' })

        expect(pick(asc, 'number')).toEqual([1, 2, 10, 10.5])
        expect(pick(desc, 'number')).toEqual([10.5, 10, 2, 1])
      })

      it('sorts by views', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, sortBy: 'views', sortOrder: 'ASC' })

        expect(pick(res, 'views')).toEqual([10, 20, 100, 105])
      })

      it('sorts by createdAt, newest first, when no sorting is given', async () => {
        const res = await request(app).get(CHAPTER_BASE).query({ mangaId })

        expect(pick(res, 'slug')).toEqual([
          'sorted-3',
          'sorted-2',
          'sorted-1',
          'sorted-0'
        ])
      })

      it('falls back to the default sorting when sortBy is not whitelisted', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, sortBy: 'userId; DROP TABLE chapter;--' })

        expect(res.status).toBe(200)
        expect(pick(res, 'slug')[0]).toBe('sorted-3')
      })

      it('falls back to DESC when sortOrder is invalid', async () => {
        const res = await request(app)
          .get(CHAPTER_BASE)
          .query({ mangaId, sortBy: 'number', sortOrder: 'sideways' })

        expect(res.status).toBe(200)
        expect(pick(res, 'number')).toEqual([10.5, 10, 2, 1])
      })
    })
  })

  // ───────────────────────── GET /chapters/search ─────────────────────────
  describe('GET /chapters/search', () => {
    /** A token that is unique to the test, so results never mix with other rows. */
    const token = () => `tok${uniq()}`

    async function chaptersNamed(...names: string[]) {
      const { mangaId, userId } = await setup()

      for (const [i, name] of names.entries())
        await createChapter({ mangaId, userId, slug: `search-${i}`, name })
    }

    const search = (q: string, query: Row = {}) =>
      request(app)
        .get(`${CHAPTER_BASE}/search`)
        .query({ q, ...query })

    it('is public and finds chapters by a part of the name', async () => {
      const t = token()
      await chaptersNamed(`The ${t} begins`, 'Something else')

      const res = await search(t)

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('success')
      expect(pick(res, 'name')).toEqual([`The ${t} begins`])
      expect(res.body.metadata.total).toBe(1)
    })

    it('is case-insensitive', async () => {
      const t = token()
      await chaptersNamed(`Dragon ${t}`)

      const res = await search(t.toUpperCase())

      expect(pick(res, 'name')).toEqual([`Dragon ${t}`])
    })

    it('trims the search text', async () => {
      const t = token()
      await chaptersNamed(`Trim ${t}`)

      const res = await search(`   ${t}   `)

      expect(res.status).toBe(200)
      expect(pick(res, 'name')).toEqual([`Trim ${t}`])
    })

    it('returns an empty page when nothing matches', async () => {
      const res = await search(`nomatch${uniq()}`)

      expect(res.status).toBe(200)
      expect(res.body.data).toEqual([])
      expect(res.body.metadata.total).toBe(0)
    })

    it('returns the default fields of a chapter', async () => {
      const t = token()
      await chaptersNamed(`Fields ${t}`)

      const res = await search(t)

      expect(res.body.data[0]).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          slug: expect.any(String),
          name: `Fields ${t}`,
          number: expect.any(Number),
          mangaId: expect.any(String),
          createdAt: expect.any(String)
        })
      )
    })

    describe('wildcards are matched literally', () => {
      it('% matches only a percent sign', async () => {
        const t = token()
        await chaptersNamed(`${t} 50% off`, `${t} 500 off`)

        const res = await search(`${t} 50%`)

        expect(pick(res, 'name')).toEqual([`${t} 50% off`])
      })

      it('_ matches only an underscore', async () => {
        const t = token()
        await chaptersNamed(`${t} a_b`, `${t} axb`)

        const res = await search(`${t} a_b`)

        expect(pick(res, 'name')).toEqual([`${t} a_b`])
      })

      it('a backslash does not break the query', async () => {
        const t = token()
        await chaptersNamed(`${t} back\\slash`)

        const res = await search(`${t} back\\slash`)

        expect(res.status).toBe(200)
        expect(pick(res, 'name')).toEqual([`${t} back\\slash`])
      })

      it('%% does not match every chapter', async () => {
        const t = token()
        await chaptersNamed(`${t} plain`)

        const res = await search('%%')

        expect(res.status).toBe(200)
        expect(pick(res, 'name')).not.toContain(`${t} plain`)
      })
    })

    it('paginates and reports the metadata', async () => {
      const t = token()
      await chaptersNamed(
        ...Array.from({ length: 5 }, (_, i) => `${t} part ${i + 1}`)
      )

      const res = await search(t, { page: 2, limit: 2 })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(2)
      expect(res.body.metadata).toEqual({
        page: 2,
        resultsNumber: 2,
        pages: 3,
        total: 5
      })
    })

    it('sorts by a whitelisted field in both directions', async () => {
      const t = token()
      await chaptersNamed(`${t} b`, `${t} c`, `${t} a`)

      const asc = await search(t, { sortBy: 'name', sortOrder: 'ASC' })
      const desc = await search(t, { sortBy: 'name', sortOrder: 'DESC' })

      expect(pick(asc, 'name')).toEqual([`${t} a`, `${t} b`, `${t} c`])
      expect(pick(desc, 'name')).toEqual([`${t} c`, `${t} b`, `${t} a`])
    })

    it.each([
      ['a limit above 100', { limit: 101 }],
      ['page 0', { page: 0 }]
    ])('rejects %s with 400', async (_label, query) => {
      const res = await search('valid text', query)

      expect(res.status).toBe(400)
    })

    describe('rejects an invalid search text with 400', () => {
      it('when q is missing', async () => {
        const res = await request(app).get(`${CHAPTER_BASE}/search`)

        expect(res.status).toBe(400)
        expect(res.body.status).toBe('fail')
      })

      it('when q is empty', async () => {
        expect((await search('')).status).toBe(400)
      })

      it('when q has one character', async () => {
        expect((await search('a')).status).toBe(400)
      })

      it('when q is only spaces', async () => {
        expect((await search('     ')).status).toBe(400)
      })

      it('when q is longer than 100 characters', async () => {
        expect((await search('a'.repeat(201))).status).toBe(400)
      })

      it('when q is sent twice (an array)', async () => {
        const res = await request(app).get(
          `${CHAPTER_BASE}/search?q=first&q=second`
        )

        expect(res.status).toBe(400)
      })

      it('when q is an object', async () => {
        const res = await request(app).get(`${CHAPTER_BASE}/search?q[name]=x`)

        expect(res.status).toBe(400)
      })
    })

    it('accepts a q of exactly 100 characters', async () => {
      const res = await search('a'.repeat(100))

      expect(res.status).toBe(200)
    })

    it('treats injection-style text as plain data, never a 500', async () => {
      const res = await search("'; DROP TABLE chapter; --")

      expect(res.status).toBeLessThan(500)
      expect(await chapterRepository().find({ take: 1 })).toBeDefined()
    })
  })

  // ───────────────────────────── GET /chapters/:id ─────────────────────────────
  describe('GET /chapters/:id', () => {
    it('is public and returns the chapter with its default fields', async () => {
      const { mangaId, userId } = await setup()
      const chapter = await createChapter({
        mangaId,
        userId,
        slug: 'one-chapter',
        name: 'One chapter',
        number: 3.5,
        volume: 1
      })

      const res = await request(app).get(`${CHAPTER_BASE}/${chapter.id}`)

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('success')
      expect(res.body.data).toEqual(
        expect.objectContaining({
          id: chapter.id,
          slug: 'one-chapter',
          name: 'One chapter',
          number: 3.5,
          volume: 1,
          mangaId,
          userId,
          createdAt: expect.any(String),
          updatedAt: expect.any(String)
        })
      )
    })

    it('returns the pages ordered by their number, not by text (1, 2, 10)', async () => {
      const { mangaId, userId } = await setup()
      const chapter = await createChapter({ mangaId, userId })
      // Created out of order on purpose
      await createPage(chapter.id, { slug: 10 })
      await createPage(chapter.id, { slug: 1 })
      await createPage(chapter.id, { slug: 2 })

      const res = await request(app).get(`${CHAPTER_BASE}/${chapter.id}`)

      expect(res.status).toBe(200)
      expect(res.body.data.pages.map((p: Row) => p.slug)).toEqual([1, 2, 10])
    })

    it('returns an empty pages array for a chapter without pages', async () => {
      const { mangaId, userId } = await setup()
      const chapter = await createChapter({ mangaId, userId })

      const res = await request(app).get(`${CHAPTER_BASE}/${chapter.id}`)

      expect(res.body.data.pages).toEqual([])
    })

    it('returns 404 for an unknown id', async () => {
      const res = await request(app).get(`${CHAPTER_BASE}/${randomUUID()}`)

      expect(res.status).toBe(404)
      expect(res.body.status).toBe('fail')
    })

    it('returns 400 for a malformed id', async () => {
      const res = await request(app).get(`${CHAPTER_BASE}/not-a-uuid`)

      expect(res.status).toBe(400)
    })

    describe('views counter', () => {
      // ASSUMPTION: the views deduplication is off in e2e (CACHE_ENABLED=false),
      // so every read counts. The deduplication has its own describe below.
      it('counts every read and returns the updated number', async () => {
        const { mangaId, userId } = await setup()
        const chapter = await createChapter({ mangaId, userId, views: 0 })

        const first = await request(app).get(`${CHAPTER_BASE}/${chapter.id}`)
        const second = await request(app).get(`${CHAPTER_BASE}/${chapter.id}`)

        expect(first.body.data.views).toBe(1)
        expect(second.body.data.views).toBe(2)

        const stored = await chapterRepository().findOneBy({ id: chapter.id })
        expect(stored?.views).toBe(2)
      })

      it('starts from the stored number', async () => {
        const { mangaId, userId } = await setup()
        const chapter = await createChapter({ mangaId, userId, views: 41 })

        const res = await request(app).get(`${CHAPTER_BASE}/${chapter.id}`)

        expect(res.body.data.views).toBe(42)
      })

      it('counts every read when the reads are concurrent (atomic increment)', async () => {
        const { mangaId, userId } = await setup()
        const chapter = await createChapter({ mangaId, userId, views: 0 })

        await Promise.all(
          Array.from({ length: 10 }, () =>
            request(app).get(`${CHAPTER_BASE}/${chapter.id}`)
          )
        )

        const stored = await chapterRepository().findOneBy({ id: chapter.id })
        expect(stored?.views).toBe(10)
      })

      it('does not count a failed read', async () => {
        const { mangaId, userId } = await setup()
        const chapter = await createChapter({ mangaId, userId, views: 0 })

        await request(app).get(`${CHAPTER_BASE}/${randomUUID()}`)
        await request(app).get(`${CHAPTER_BASE}/not-a-uuid`)

        const stored = await chapterRepository().findOneBy({ id: chapter.id })
        expect(stored?.views).toBe(0)
      })
    })

    describe('views deduplication (one view per viewer and hour)', () => {
      // Needs CACHE_REDIS_URL in .env.e2e: ViewCounter is only enabled with a store.
      beforeAll(() => viewCounter.setEnabled(true))
      afterAll(() => viewCounter.setEnabled(false))
      beforeEach(() => viewCounter.flush())

      it('counts the same viewer once', async () => {
        expect(viewCounter.isEnabled).toBe(true)

        const { mangaId, userId } = await setup()
        const chapter = await createChapter({ mangaId, userId, views: 0 })
        const url = `${CHAPTER_BASE}/${chapter.id}`

        const first = await request(app).get(url).set('User-Agent', 'viewer-a')
        const second = await request(app).get(url).set('User-Agent', 'viewer-a')

        expect(first.body.data.views).toBe(1)
        expect(second.status).toBe(200)

        const stored = await chapterRepository().findOneBy({ id: chapter.id })
        expect(stored?.views).toBe(1)
      })

      it('counts a different viewer again', async () => {
        const { mangaId, userId } = await setup()
        const chapter = await createChapter({ mangaId, userId, views: 0 })
        const url = `${CHAPTER_BASE}/${chapter.id}`

        await request(app).get(url).set('User-Agent', 'viewer-a')
        await request(app).get(url).set('User-Agent', 'viewer-b')

        const stored = await chapterRepository().findOneBy({ id: chapter.id })
        expect(stored?.views).toBe(2)
      })

      it('counts the same viewer once per chapter', async () => {
        const { mangaId, userId } = await setup()
        const a = await createChapter({ mangaId, userId, views: 0 })
        const b = await createChapter({ mangaId, userId, views: 0 })

        await request(app)
          .get(`${CHAPTER_BASE}/${a.id}`)
          .set('User-Agent', 'viewer-a')
        await request(app)
          .get(`${CHAPTER_BASE}/${b.id}`)
          .set('User-Agent', 'viewer-a')

        expect((await chapterRepository().findOneBy({ id: a.id }))?.views).toBe(
          1
        )
        expect((await chapterRepository().findOneBy({ id: b.id }))?.views).toBe(
          1
        )
      })

      it('counts the same viewer again after the keys are flushed (the window is over)', async () => {
        const { mangaId, userId } = await setup()
        const chapter = await createChapter({ mangaId, userId, views: 0 })
        const url = `${CHAPTER_BASE}/${chapter.id}`

        await request(app).get(url).set('User-Agent', 'viewer-a')
        await viewCounter.flush()
        await request(app).get(url).set('User-Agent', 'viewer-a')

        const stored = await chapterRepository().findOneBy({ id: chapter.id })
        expect(stored?.views).toBe(2)
      })
    })
  })
})
