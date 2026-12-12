import request from 'supertest'
import { randomUUID } from 'crypto'
import { app } from '../../app'
import {
  loginAsSeedAdmin,
  loginAsSeedRegularUser
} from '../helpers/auth.helpers'
import {
  CATEGORY_BASE,
  categoryMangaRepository,
  categoryRepository,
  seedCategory,
  validCategoryBody
} from '../helpers/category.helpers'
import { createOwnedManga } from '../helpers/manga.helpers'
import { loginWithPermissions } from '../helpers/chapter.helpers'
import {
  countRows,
  runCleanups,
  trackCreated,
  uniq
} from '../helpers/db.helpers'
import {
  SEED_COUNTS,
  SEED_HOT_SPOTS,
  SEED_USERS,
  categoryName,
  categorySlug,
  seedId
} from '../../seed/e2e/seed.constants'

/**
 * Runs against the seeded database (npm run e2e:prepare):
 * 55 categories (`Seed Category 01` ... `Seed Category 55`), category #1 holds
 * all 60 manga. Every test that creates a row removes it in afterEach.
 */

const TOTAL = SEED_COUNTS.categories

const pagesOf = (total: number, limit: number) => Math.ceil(total / limit)
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)
const names = (res: request.Response) =>
  res.body.data.map((c: { name: string }) => c.name)

describe('Category endpoints', () => {
  let adminCookie: string
  let userCookie: string

  beforeAll(async () => {
    adminCookie = (await loginAsSeedAdmin()).cookieHeader
    userCookie = (await loginAsSeedRegularUser()).cookieHeader
  })

  afterEach(runCleanups)

  describe('GET /categories', () => {
    it('lists the seeded categories publicly with pagination metadata', async () => {
      const res = await request(app)
        .get(CATEGORY_BASE)
        .query({ limit: 20, page: 1 })

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('success')
      expect(res.body.data).toHaveLength(20)
      expect(res.body.metadata).toMatchObject({
        page: 1,
        resultsNumber: 20,
        pages: pagesOf(TOTAL, 20),
        total: TOTAL
      })
    })

    it('returns the last page with the remaining rows', async () => {
      const res = await request(app)
        .get(CATEGORY_BASE)
        .query({ limit: 20, page: 3 })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(TOTAL - 40)
      expect(res.body.metadata.page).toBe(3)
    })

    it('returns an empty page beyond the last one, with the real total', async () => {
      const res = await request(app)
        .get(CATEGORY_BASE)
        .query({ limit: 20, page: 4 })

      expect(res.status).toBe(200)
      expect(res.body.data).toEqual([])
      expect(res.body.metadata.total).toBe(TOTAL)
    })

    it('filters by name and slug', async () => {
      const byName = await request(app)
        .get(CATEGORY_BASE)
        .query({ name: categoryName(7) })
      const bySlug = await request(app)
        .get(CATEGORY_BASE)
        .query({ slug: categorySlug(12) })

      expect(byName.body.data).toHaveLength(1)
      expect(byName.body.data[0].id).toBe(seedId('category', 7))
      expect(bySlug.body.data).toHaveLength(1)
      expect(bySlug.body.data[0].slug).toBe(categorySlug(12))
    })

    it('supports the [ne] operator', async () => {
      const res = await request(app)
        .get(CATEGORY_BASE)
        .query({ name: `[ne]${categoryName(1)}`, limit: 100 })

      expect(res.status).toBe(200)
      expect(res.body.data).toHaveLength(TOTAL - 1)
      expect(names(res)).not.toContain(categoryName(1))
    })

    it('sorts by name in the requested order', async () => {
      const asc = await request(app)
        .get(CATEGORY_BASE)
        .query({ sortBy: 'name', sortOrder: 'ASC', limit: 3 })
      const desc = await request(app)
        .get(CATEGORY_BASE)
        .query({ sortBy: 'name', sortOrder: 'DESC', limit: 3 })

      expect(names(asc)).toEqual(range(1, 3).map(categoryName))
      expect(names(desc)).toEqual(
        [TOTAL, TOTAL - 1, TOTAL - 2].map(categoryName)
      )
    })

    it('falls back to the default sort (newest first) when sortBy is not whitelisted', async () => {
      const res = await request(app)
        .get(CATEGORY_BASE)
        .query({ sortBy: 'password;DROP TABLE category' })

      expect(res.status).toBe(200)
      expect(res.body.data[0].name).toBe(categoryName(TOTAL))
    })

    it.each(['limit=0', 'limit=101', 'limit=1.5', 'page=0', 'page=-1'])(
      'rejects invalid pagination (%s) with 400',
      async (query) => {
        const res = await request(app).get(`${CATEGORY_BASE}?${query}`)

        expect(res.status).toBe(400)
        expect(res.body.status).toBe('fail')
      }
    )

    it('ignores filters that the DTO does not declare', async () => {
      const res = await request(app).get(CATEGORY_BASE).query({ unknown: 'x' })

      expect(res.status).toBe(200)
      expect(res.body.metadata.total).toBe(TOTAL)
    })
  })

  describe('GET /categories/:id/manga', () => {
    it('returns the seeded category with all of its manga', async () => {
      const res = await request(app)
        .get(`${CATEGORY_BASE}/${SEED_HOT_SPOTS.categoryWithAllManga}/manga`)
        .query({ limit: SEED_COUNTS.mangas + 20 })

      expect(res.status).toBe(200)
      expect(res.body.data.id).toBe(SEED_HOT_SPOTS.categoryWithAllManga)
      expect(res.body.data.manga).toHaveLength(SEED_COUNTS.mangas)
    })

    it('returns the seeded category with pagination of its manga', async () => {
      const res = await request(app)
        .get(`${CATEGORY_BASE}/${SEED_HOT_SPOTS.categoryWithAllManga}/manga`)
        .query({ page: 1, limit: 10 })

      expect(res.status).toBe(200)
      expect(res.body.data.id).toBe(SEED_HOT_SPOTS.categoryWithAllManga)
      expect(res.body.data.manga).toHaveLength(10)
    })

    it('returns the manga relation as an empty list for a category without manga', async () => {
      const category = await seedCategory()

      const res = await request(app).get(
        `${CATEGORY_BASE}/${category.id}/manga`
      )

      expect(res.status).toBe(200)
      expect(res.body.data.id).toBe(category.id)
      expect(res.body.data.manga).toEqual([])
    })

    it('returns 404 for an unknown id', async () => {
      const res = await request(app).get(
        `${CATEGORY_BASE}/${randomUUID()}/manga`
      )

      expect(res.status).toBe(404)
      expect(res.body.status).toBe('fail')
    })

    it('returns 400 for a malformed id', async () => {
      const res = await request(app).get(`${CATEGORY_BASE}/not-a-uuid/manga`)

      expect(res.status).toBe(400)
    })
  })

  describe('POST /categories', () => {
    it('creates a category as an admin and stores it', async () => {
      const body = validCategoryBody()

      const res = await request(app)
        .post(CATEGORY_BASE)
        .set('Cookie', adminCookie)
        .send(body)
      trackCreated(categoryRepository, res)

      expect(res.status).toBe(201)
      expect(res.body.status).toBe('success')
      expect(res.body.data).toMatchObject(body)
      expect(res.body.data.id).toEqual(expect.any(String))

      const list = await request(app)
        .get(CATEGORY_BASE)
        .query({ slug: body.slug })
      expect(list.body.data).toHaveLength(1)
    })

    it('returns 401 without authentication', async () => {
      const before = await countRows(categoryRepository)

      const res = await request(app)
        .post(CATEGORY_BASE)
        .send(validCategoryBody())
      trackCreated(categoryRepository, res)

      expect(res.status).toBe(401)
      expect(await countRows(categoryRepository)).toBe(before)
    })

    it('returns 403 for a user without the add_category permission', async () => {
      const before = await countRows(categoryRepository)

      const res = await request(app)
        .post(CATEGORY_BASE)
        .set('Cookie', userCookie)
        .send(validCategoryBody())
      trackCreated(categoryRepository, res)

      expect(res.status).toBe(403)
      expect(await countRows(categoryRepository)).toBe(before)
    })

    it('rejects a duplicate name and a duplicate slug with 400', async () => {
      const existing = await seedCategory()

      const sameName = await request(app)
        .post(CATEGORY_BASE)
        .set('Cookie', adminCookie)
        .send({ ...validCategoryBody(), name: existing.name })
      trackCreated(categoryRepository, sameName)

      const sameSlug = await request(app)
        .post(CATEGORY_BASE)
        .set('Cookie', adminCookie)
        .send({ ...validCategoryBody(), slug: existing.slug })
      trackCreated(categoryRepository, sameSlug)

      expect(sameName.status).toBe(400)
      expect(sameSlug.status).toBe(400)
    })

    it('rejects the name and the slug of a SEEDED category with 400', async () => {
      const res = await request(app)
        .post(CATEGORY_BASE)
        .set('Cookie', adminCookie)
        .send({ name: categoryName(1), slug: categorySlug(1) })
      trackCreated(categoryRepository, res)

      expect(res.status).toBe(400)
    })

    it.each([
      ['missing name', { slug: 'valid-slug' }],
      ['missing slug', { name: 'Valid name' }],
      ['name too short', { name: 'a', slug: 'valid-slug' }],
      ['name too long', { name: 'a'.repeat(51), slug: 'valid-slug' }],
      ['slug too short', { name: 'Valid name', slug: 'a' }],
      ['slug too long', { name: 'Valid name', slug: 'a'.repeat(51) }],
      ['name is not a string', { name: 12345, slug: 'valid-slug' }],
      ['empty body', {}]
    ])('rejects an invalid body (%s) with 400', async (_label, body) => {
      const before = await countRows(categoryRepository)

      const res = await request(app)
        .post(CATEGORY_BASE)
        .set('Cookie', adminCookie)
        .send(body)
      trackCreated(categoryRepository, res)

      expect(res.status).toBe(400)
      expect(res.body.status).toBe('fail')
      expect(await countRows(categoryRepository)).toBe(before)
    })

    it('accepts the boundary lengths (2 and 50 characters)', async () => {
      // Unique values: the columns are unique and the boundary lengths are fixed
      const min = await request(app)
        .post(CATEGORY_BASE)
        .set('Cookie', adminCookie)
        .send({ name: uniq().slice(0, 2), slug: uniq().slice(0, 2) })
      trackCreated(categoryRepository, min)

      const max = await request(app)
        .post(CATEGORY_BASE)
        .set('Cookie', adminCookie)
        .send({
          name: `${uniq()}${'n'.repeat(42)}`,
          slug: `${uniq()}${'s'.repeat(42)}`
        })
      trackCreated(categoryRepository, max)

      expect(min.status).toBe(201)
      expect(max.status).toBe(201)
    })

    it('ignores an id (or timestamps) sent in the body', async () => {
      const forcedId = randomUUID()

      const res = await request(app)
        .post(CATEGORY_BASE)
        .set('Cookie', adminCookie)
        .send({
          ...validCategoryBody(),
          id: forcedId,
          createdAt: '2000-01-01T00:00:00.000Z'
        })
      trackCreated(categoryRepository, res)

      expect(res.status).toBe(201)
      expect(res.body.data.id).not.toBe(forcedId)
      expect(res.body.data.createdAt).not.toContain('2000-01-01')
    })
  })

  describe('PATCH /categories/:id', () => {
    it('updates the name and keeps the slug', async () => {
      const category = await seedCategory()

      const res = await request(app)
        .patch(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', adminCookie)
        .send({ name: `Renamed ${uniq()}` })

      expect(res.status).toBe(200)
      expect(res.body.data).toMatchObject({
        id: category.id,
        slug: category.slug
      })
      expect(res.body.data.name).toMatch(/^Renamed /)
    })

    it('updates the slug', async () => {
      const category = await seedCategory()
      const slug = `new-slug-${uniq()}`

      const res = await request(app)
        .patch(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', adminCookie)
        .send({ slug })

      expect(res.status).toBe(200)
      expect(res.body.data.slug).toBe(slug)
    })

    it('returns 401 without authentication', async () => {
      const category = await seedCategory()

      const res = await request(app)
        .patch(`${CATEGORY_BASE}/${category.id}`)
        .send({ name: 'Renamed' })

      expect(res.status).toBe(401)
    })

    it('returns 403 for a user without the edit_category permission', async () => {
      const category = await seedCategory()

      const res = await request(app)
        .patch(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', userCookie)
        .send({ name: 'Renamed' })

      expect(res.status).toBe(403)
    })

    it('returns 404 for an unknown id', async () => {
      const res = await request(app)
        .patch(`${CATEGORY_BASE}/${randomUUID()}`)
        .set('Cookie', adminCookie)
        .send({ name: 'Renamed' })

      expect(res.status).toBe(404)
    })

    it('returns 400 for a malformed id', async () => {
      const res = await request(app)
        .patch(`${CATEGORY_BASE}/not-a-uuid`)
        .set('Cookie', adminCookie)
        .send({ name: 'Renamed' })

      expect(res.status).toBe(400)
    })

    it('returns 400 when the body is invalid', async () => {
      const category = await seedCategory()

      const res = await request(app)
        .patch(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', adminCookie)
        .send({ name: 'a' })

      expect(res.status).toBe(400)
    })

    it('returns 400 when the new name belongs to another category', async () => {
      const first = await seedCategory()
      const second = await seedCategory()

      const res = await request(app)
        .patch(`${CATEGORY_BASE}/${second.id}`)
        .set('Cookie', adminCookie)
        .send({ name: first.name })

      expect(res.status).toBe(400)
    })

    it('returns 400 when the new name belongs to a SEEDED category', async () => {
      const category = await seedCategory()

      const res = await request(app)
        .patch(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', adminCookie)
        .send({ name: categoryName(1) })

      expect(res.status).toBe(400)
    })
  })

  describe('DELETE /categories/:id', () => {
    it('deletes the category and returns 204 without a body', async () => {
      const category = await seedCategory()

      const res = await request(app)
        .delete(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', adminCookie)

      expect(res.status).toBe(204)
      expect(res.body).toEqual({})

      const resList = await request(app).get(
        `${CATEGORY_BASE}/${category.id}/manga`
      )
      expect(resList.status).toBe(404)
    })

    it('does not touch the seed: the total is back to the seeded count', async () => {
      const category = await seedCategory()

      await request(app)
        .delete(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', adminCookie)

      const res = await request(app).get(CATEGORY_BASE)
      expect(res.body.metadata.total).toBe(TOTAL)
    })

    it('returns 404 when deleting the same category twice', async () => {
      const category = await seedCategory()

      await request(app)
        .delete(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', adminCookie)

      const second = await request(app)
        .delete(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', adminCookie)

      expect(second.status).toBe(404)
    })

    it('returns 401 without authentication', async () => {
      const category = await seedCategory()

      const res = await request(app).delete(`${CATEGORY_BASE}/${category.id}`)

      expect(res.status).toBe(401)
    })

    it('returns 403 for a user without the delete_category permission', async () => {
      const category = await seedCategory()

      const res = await request(app)
        .delete(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', userCookie)

      expect(res.status).toBe(403)

      const resList = await request(app).get(
        `${CATEGORY_BASE}/${category.id}/manga`
      )
      expect(resList.status).toBe(200)
    })

    it('returns 404 for an unknown id', async () => {
      const res = await request(app)
        .delete(`${CATEGORY_BASE}/${randomUUID()}`)
        .set('Cookie', adminCookie)

      expect(res.status).toBe(404)
    })

    it('returns 400 for a malformed id', async () => {
      const res = await request(app)
        .delete(`${CATEGORY_BASE}/not-a-uuid`)
        .set('Cookie', adminCookie)

      expect(res.status).toBe(400)
    })
  })

  describe('DELETE /categories/:id with bound manga', () => {
    /** A category bound to one manga; both are removed after the test. */
    const seedBoundCategory = async () => {
      const category = await seedCategory()
      const manga = await createOwnedManga(SEED_USERS.admin.id)
      await categoryMangaRepository.createOne({
        data: { categoryId: category.id, mangaId: manga.id }
      })

      return { category, manga }
    }

    const linksOf = (categoryId: string) =>
      categoryMangaRepository.getCount({ where: { categoryId } })

    it('returns 409 and keeps the category and its link', async () => {
      const { category } = await seedBoundCategory()

      const res = await request(app)
        .delete(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', adminCookie)

      expect(res.status).toBe(409)
      expect(res.body.status).toBe('fail')
      expect(await categoryRepository.findOneById(category.id)).not.toBeNull()
      expect(await linksOf(category.id)).toBe(1)
    })

    it('deletes the category once the manga is unbound', async () => {
      const { category } = await seedBoundCategory()
      await categoryMangaRepository.delete({ categoryId: category.id })

      const res = await request(app)
        .delete(`${CATEGORY_BASE}/${category.id}`)
        .set('Cookie', adminCookie)

      expect(res.status).toBe(204)
    })

    it('is also refused by the database, without the service check', async () => {
      const { category } = await seedBoundCategory()

      await expect(
        categoryRepository.delete({ id: category.id })
      ).rejects.toMatchObject({ code: 'P2003' })
      expect(await linksOf(category.id)).toBe(1)
    })
  })

  describe('GET /categories/manage', () => {
    const url = `${CATEGORY_BASE}/manage`

    it('returns each category with its manga count', async () => {
      const unbound = await seedCategory()

      const all = await request(app)
        .get(url)
        .set('Cookie', adminCookie)
        .query({ name: categoryName(1) })
      const none = await request(app)
        .get(url)
        .set('Cookie', adminCookie)
        .query({ slug: unbound.slug })

      expect(all.status).toBe(200)
      expect(all.body.data[0].mangaCount).toBe(SEED_COUNTS.mangas)
      expect(none.body.data[0]).toMatchObject({
        id: unbound.id,
        mangaCount: 0
      })
    })

    it('paginates and sorts', async () => {
      const res = await request(app)
        .get(url)
        .set('Cookie', adminCookie)
        .query({ sortBy: 'name', sortOrder: 'ASC', limit: 3 })

      expect(names(res)).toEqual(range(1, 3).map(categoryName))
      expect(res.body.metadata).toMatchObject({
        total: TOTAL,
        pages: pagesOf(TOTAL, 3)
      })
    })

    it('returns 401 without authentication', async () => {
      const res = await request(app).get(url)

      expect(res.status).toBe(401)
    })

    it('returns 403 without the manage_categories permission', async () => {
      const res = await request(app).get(url).set('Cookie', userCookie)

      expect(res.status).toBe(403)
    })
  })

  describe('non-admin users with a category permission', () => {
    it('can create, edit and delete with only the matching permissions', async () => {
      const { cookieHeader } = await loginWithPermissions(
        'add_category',
        'edit_category',
        'delete_category'
      )

      const created = await request(app)
        .post(CATEGORY_BASE)
        .set('Cookie', cookieHeader)
        .send(validCategoryBody())
      trackCreated(categoryRepository, created)
      const itemUrl = `${CATEGORY_BASE}/${created.body.data?.id}`

      const edited = await request(app)
        .patch(itemUrl)
        .set('Cookie', cookieHeader)
        .send({ name: `Renamed ${uniq()}` })
      const deleted = await request(app)
        .delete(itemUrl)
        .set('Cookie', cookieHeader)

      expect(created.status).toBe(201)
      expect(edited.status).toBe(200)
      expect(deleted.status).toBe(204)
    })
  })
})
