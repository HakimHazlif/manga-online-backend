import request from 'supertest'
import { randomUUID } from 'crypto'
import { app } from '../../app'
import { clearMailQueue } from '../setup/waitForMailJob'
import {
  CHAPTER_BASE,
  chapterRepository,
  createChapter,
  createMangaFor,
  createPage,
  createUserId,
  loginAsAdminWithId,
  loginAsEditor,
  loginAsPlainUser,
  loginWithPermissions,
  pageRepository,
  validChapterBody
} from '../helpers/chapter.helpers'

type Row = Record<string, unknown>

// TODO: the test of unique slug still fails. I should to ensure if it does not lead to conflict between the old data

/** The editor owns the manga and the chapter; `other` has the same permissions but owns nothing. */
async function ownerSetup() {
  const owner = await loginAsEditor()
  const manga = await createMangaFor(owner.userId)
  const chapter = await createChapter({
    mangaId: manga.id,
    userId: owner.userId,
    slug: 'original-slug',
    name: 'Original name',
    number: 5,
    volume: 2
  })

  return { owner, mangaId: manga.id, chapter }
}

const stored = (id: string) => chapterRepository().findOneBy({ id })

describe('Chapter write endpoints', () => {
  beforeEach(async () => {
    await clearMailQueue()
  })

  // ───────────────────────────── POST /chapters ─────────────────────────────
  describe('POST /chapters', () => {
    it('rejects an unauthenticated request with 401', async () => {
      const userId = await createUserId()
      const manga = await createMangaFor(userId)

      const res = await request(app)
        .post(CHAPTER_BASE)
        .send(validChapterBody(manga.id))

      expect(res.status).toBe(401)
    })

    it('rejects a user without the add_chapter permission with 403', async () => {
      const user = await loginAsPlainUser()
      const manga = await createMangaFor(user.userId)
      const body = validChapterBody(manga.id)

      const res = await request(app)
        .post(CHAPTER_BASE)
        .set('Cookie', user.cookieHeader)
        .send(body)

      expect(res.status).toBe(403)
      expect(
        await chapterRepository().findOneBy({ slug: body.slug })
      ).toBeNull()
    })

    describe('permissions (add_chapter or add_chapter_to_any_manga)', () => {
      it('rejects a user that only has the edit_any_chapter and delete_any_chapter permissions with 403', async () => {
        const user = await loginWithPermissions(
          'edit_any_chapter',
          'delete_any_chapter'
        )
        const manga = await createMangaFor(user.userId)
        const body = validChapterBody(manga.id)

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', user.cookieHeader)
          .send(body)

        expect(res.status).toBe(403)
        expect(
          await chapterRepository().findOneBy({ slug: body.slug })
        ).toBeNull()
      })

      it('lets add_chapter_to_any_manga add a chapter to a manga owned by someone else', async () => {
        const mangaOwner = await createUserId()
        const manga = await createMangaFor(mangaOwner)
        const user = await loginWithPermissions('add_chapter_to_any_manga')

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', user.cookieHeader)
          .send(validChapterBody(manga.id))

        expect(res.status).toBe(201)
        expect(res.body.data.mangaId).toBe(manga.id)
        expect(res.body.data.userId).toBe(user.userId)
      })

      it('lets add_chapter_to_any_manga add a chapter to the own manga too', async () => {
        const user = await loginWithPermissions('add_chapter_to_any_manga')
        const manga = await createMangaFor(user.userId)

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', user.cookieHeader)
          .send(validChapterBody(manga.id))

        expect(res.status).toBe(201)
      })

      // add_chapter alone only works on the user's own manga: the "any" permissions
      // of the other routes must not widen it
      it('does not let add_chapter plus edit_any_chapter and delete_any_chapter add a chapter to the manga of someone else', async () => {
        const mangaOwner = await createUserId()
        const manga = await createMangaFor(mangaOwner)
        const user = await loginWithPermissions(
          'add_chapter',
          'edit_any_chapter',
          'delete_any_chapter'
        )
        const body = validChapterBody(manga.id)

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', user.cookieHeader)
          .send(body)

        expect(res.status).toBe(403)
        expect(
          await chapterRepository().findOneBy({ slug: body.slug })
        ).toBeNull()
      })

      it('returns 409 for a manga that does not exist when the user can add to any manga (foreign key)', async () => {
        const user = await loginWithPermissions('add_chapter_to_any_manga')

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', user.cookieHeader)
          .send(validChapterBody(randomUUID()))

        expect(res.status).toBe(409)
      })
    })

    describe('ownership of the manga', () => {
      it('lets the owner of the manga create a chapter, owned by them', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)
        const body = validChapterBody(manga.id, { number: 7 })

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(body)

        expect(res.status).toBe(201)
        expect(res.body.status).toBe('success')
        expect(res.body.data).toEqual(
          expect.objectContaining({
            id: expect.any(String),
            slug: body.slug,
            name: body.name,
            number: 7,
            mangaId: manga.id,
            userId: owner.userId
          })
        )

        const saved = await stored(res.body.data.id)
        expect(saved?.userId).toBe(owner.userId)
      })

      it('creates the first chapter of a manga (the owner has no chapter yet)', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)

        expect(
          await chapterRepository().findOneBy({ mangaId: manga.id })
        ).toBeNull()

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(validChapterBody(manga.id))

        expect(res.status).toBe(201)
      })

      it('rejects a user who has the permission but does not own the manga with 403', async () => {
        const owner = await createUserId()
        const manga = await createMangaFor(owner)
        const other = await loginAsEditor()
        const body = validChapterBody(manga.id)

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', other.cookieHeader)
          .send(body)

        expect(res.status).toBe(403)
        expect(
          await chapterRepository().findOneBy({ slug: body.slug })
        ).toBeNull()
      })

      it('lets an Admin create a chapter in any manga, owned by the Admin', async () => {
        const mangaOwner = await createUserId()
        const manga = await createMangaFor(mangaOwner)
        const admin = await loginAsAdminWithId()

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', admin.cookieHeader)
          .send(validChapterBody(manga.id))

        expect(res.status).toBe(201)
        expect(res.body.data.userId).toBe(admin.userId)
      })

      it('returns 404 for a manga that does not exist when the user can only add to the own manga', async () => {
        const editor = await loginAsEditor()

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', editor.cookieHeader)
          .send(validChapterBody(randomUUID()))

        expect(res.status).toBe(404)
      })

      it('returns 409 for a manga that does not exist as an Admin (foreign key)', async () => {
        const admin = await loginAsAdminWithId()

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', admin.cookieHeader)
          .send(validChapterBody(randomUUID()))

        expect(res.status).toBe(409)
      })

      it('does not let the client choose the owner of the chapter', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)
        const stranger = await createUserId()

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send({ ...validChapterBody(manga.id), userId: stranger })

        expect(res.status).toBe(201)
        expect(res.body.data.userId).toBe(owner.userId)
      })
    })

    describe('validation', () => {
      it.each([
        ['a missing slug', { slug: undefined }],
        ['an empty slug', { slug: '' }],
        ['a slug shorter than 3 characters', { slug: 'ab' }],
        ['a slug longer than 250 characters', { slug: 'a'.repeat(251) }],
        ['a slug with uppercase letters or spaces', { slug: 'Bad Slug' }],
        ['a slug that ends with a dash', { slug: 'chapter-' }],
        ['a slug that is not a string', { slug: 12345 }],
        ['a missing number', { number: undefined }],
        ['a negative number', { number: -1 }],
        ['a number sent as text', { number: '5' }],
        ['a null number', { number: null }],
        ['a name shorter than 3 characters', { name: 'ab' }],
        ['a name longer than 250 characters', { name: 'a'.repeat(251) }],
        ['a name that is not a string', { name: 12345 }],
        ['a volume of 0', { volume: 0 }],
        ['a negative volume', { volume: -1 }],
        ['a decimal volume', { volume: 1.5 }],
        ['a volume sent as text', { volume: '2' }],
        ['a missing mangaId', { mangaId: undefined }],
        ['a mangaId that is not a UUID', { mangaId: 'not-a-uuid' }],
        ['pages that are not an array', { pages: 'pages' }],
        ['a page without an image', { pages: [{ slug: 1 }] }],
        [
          'a page with slug less than 0',
          { pages: [{ image: 'pages/a.webp', slug: -1 }] }
        ]
      ])('rejects %s with 400', async (_label, override) => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)
        const body = validChapterBody(manga.id, override as Row)

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(body)

        expect(res.status).toBe(400)
        expect(res.body.status).toBe('fail')
        expect(
          await chapterRepository().findOneBy({ mangaId: manga.id })
        ).toBeNull()
      })

      it('rejects an empty body with 400', async () => {
        const user = await loginWithPermissions('add_chapter_to_any_manga')

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', user.cookieHeader)
          .send({})

        expect(res.status).toBe(400)
      })

      // The ownership check reads mangaId from the body, so it must not run on an
      // unvalidated body: a missing or malformed id is a 400, not a 403 or a 404.
      it.each([
        ['a missing mangaId', { mangaId: undefined }],
        ['a mangaId that is not a UUID', { mangaId: 'not-a-uuid' }],
        ['a mangaId that is an object', { mangaId: { not: 'x' } }]
      ])(
        'rejects %s with 400 for a user that can add only to the own manga',
        async (_label, override) => {
          const owner = await loginAsEditor()
          const manga = await createMangaFor(owner.userId)

          const res = await request(app)
            .post(CHAPTER_BASE)
            .set('Cookie', owner.cookieHeader)
            .send(validChapterBody(manga.id, override))

          expect(res.status).toBe(400)
        }
      )

      it.each([
        ['a missing mangaId', { mangaId: undefined }],
        ['a mangaId that is not a UUID', { mangaId: 'not-a-uuid' }]
      ])(
        'rejects %s with 400 for a user that can add to any manga',
        async (_label, override) => {
          const user = await loginWithPermissions('add_chapter_to_any_manga')

          const res = await request(app)
            .post(CHAPTER_BASE)
            .set('Cookie', user.cookieHeader)
            .send(validChapterBody(randomUUID(), override))

          expect(res.status).toBe(400)
        }
      )

      it.each([
        ['a slug of exactly 3 characters', { slug: 'abc' }],
        ['a slug of exactly 250 characters', { slug: 'a'.repeat(250) }],
        ['a slug with digits and dashes', { slug: 'chapter-10-5' }],
        ['a number of 0', { number: 0 }],
        ['a decimal number', { number: 10.5 }],
        ['a name of exactly 3 characters', { name: 'abc' }],
        ['a null name', { name: null }],
        ['no name', { name: undefined }],
        ['a volume of 1', { volume: 1 }],
        ['a null volume', { volume: null }],
        [
          'a page with slug with 0',
          { pages: [{ image: 'pages/a.webp', slug: 0 }] }
        ],
        ['an empty list of pages', { pages: [] }]
      ])('accepts %s', async (_label, override) => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(validChapterBody(manga.id, override as Row))

        expect(res.status).toBe(201)
      })

      it('starts with 0 views and ignores id, views and dates sent in the body', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)
        const forgedId = randomUUID()

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send({
            ...validChapterBody(manga.id),
            id: forgedId,
            views: 999,
            createdAt: '2000-01-01T00:00:00.000Z'
          })

        expect(res.status).toBe(201)
        expect(res.body.data.id).not.toBe(forgedId)
        expect(res.body.data.views).toBe(0)
        expect(res.body.data.createdAt).not.toContain('2000-01-01')
      })

      it('treats injection-style text as plain data, never a 500', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(
            validChapterBody(manga.id, { name: "x'); DROP TABLE chapter;--" })
          )

        expect(res.status).toBe(201)
        expect(res.body.data.name).toBe("x'); DROP TABLE chapter;--")
      })
    })

    describe('slug uniqueness (a slug is unique inside its manga)', () => {
      it('rejects a second chapter with the same slug in the same manga with 400', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)
        const body = validChapterBody(manga.id, { slug: 'same-slug' })

        const first = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(body)
        const second = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send({ ...body, number: 2 })

        expect(first.status).toBe(201)
        expect(second.status).toBe(400)
        expect(
          await chapterRepository().find({ where: { mangaId: manga.id } })
        ).toHaveLength(1)
      })

      it('allows the same slug in another manga', async () => {
        const owner = await loginAsEditor()
        const first = await createMangaFor(owner.userId)
        const second = await createMangaFor(owner.userId)

        const a = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(validChapterBody(first.id, { slug: 'shared-slug' }))
        const b = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(validChapterBody(second.id, { slug: 'shared-slug' }))

        expect(a.status).toBe(201)
        expect(b.status).toBe(201)
      })

      it('lets two simultaneous requests with the same slug succeed only once', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)
        const body = validChapterBody(manga.id, { slug: 'race-slug' })

        const [a, b] = await Promise.all([
          request(app)
            .post(CHAPTER_BASE)
            .set('Cookie', owner.cookieHeader)
            .send(body),
          request(app)
            .post(CHAPTER_BASE)
            .set('Cookie', owner.cookieHeader)
            .send(body)
        ])

        expect([a.status, b.status].sort()).toEqual([201, 400])
      })
    })

    describe('pages created together with the chapter', () => {
      // ASSUMPTION: the Prisma adapter turns `pages` into a nested create.
      it('creates the chapter and its pages', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(
            validChapterBody(manga.id, {
              pages: [
                { image: 'pages/a.webp', slug: 1 },
                { image: 'pages/b.webp', slug: 2, external: false },
                {
                  image: 'https://cdn.example.com/c.webp',
                  slug: 3,
                  external: true
                }
              ]
            })
          )

        expect(res.status).toBe(201)

        const read = await request(app).get(
          `${CHAPTER_BASE}/${res.body.data.id}`
        )
        expect(read.body.data.pages.map((p: Row) => p.slug)).toEqual([1, 2, 3])
      })

      it('saves nothing when one of the pages is invalid', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)
        const body = validChapterBody(manga.id, {
          pages: [
            { image: 'pages/a.webp', slug: 1 },
            { image: 'javascript:alert(1)', slug: 2 }
          ]
        })

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(body)

        expect(res.status).toBe(400)
        expect(
          await chapterRepository().findOneBy({ slug: body.slug })
        ).toBeNull()
      })

      it('rejects two pages with the same number with 400 and saves nothing', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)
        const body = validChapterBody(manga.id, {
          pages: [
            { image: 'pages/a.webp', slug: 1 },
            { image: 'pages/b.webp', slug: 1 }
          ]
        })

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(body)

        expect(res.status).toBe(400)
        expect(
          await chapterRepository().findOneBy({ slug: body.slug })
        ).toBeNull()
      })

      it('rejects more than 500 pages with 400', async () => {
        const owner = await loginAsEditor()
        const manga = await createMangaFor(owner.userId)
        const pages = Array.from({ length: 501 }, (_, i) => ({
          image: `pages/${i}.webp`,
          slug: i + 1
        }))

        const res = await request(app)
          .post(CHAPTER_BASE)
          .set('Cookie', owner.cookieHeader)
          .send(validChapterBody(manga.id, { pages }))

        expect(res.status).toBe(400)
      })
    })

    it('makes the new chapter visible in the public list', async () => {
      const owner = await loginAsEditor()
      const manga = await createMangaFor(owner.userId)
      const body = validChapterBody(manga.id)

      await request(app)
        .post(CHAPTER_BASE)
        .set('Cookie', owner.cookieHeader)
        .send(body)

      const res = await request(app)
        .get(CHAPTER_BASE)
        .query({ mangaId: manga.id })

      expect(res.body.data.map((c: Row) => c.slug)).toEqual([body.slug])
    })
  })

  // ───────────────────────────── PATCH /chapters/:id ─────────────────────────────
  describe('PATCH /chapters/:id', () => {
    const patch = (id: string, cookie: string | undefined, body: Row) => {
      const req = request(app).patch(`${CHAPTER_BASE}/${id}`)
      return (cookie ? req.set('Cookie', cookie) : req).send(body)
    }

    it('rejects an unauthenticated request with 401', async () => {
      const { chapter } = await ownerSetup()

      const res = await patch(chapter.id, undefined, { name: 'Renamed' })

      expect(res.status).toBe(401)
      expect((await stored(chapter.id))?.name).toBe('Original name')
    })

    it('rejects a user without the edit_chapter permission with 403', async () => {
      const { chapter } = await ownerSetup()
      const user = await loginAsPlainUser()

      const res = await patch(chapter.id, user.cookieHeader, {
        name: 'Renamed'
      })

      expect(res.status).toBe(403)
      expect((await stored(chapter.id))?.name).toBe('Original name')
    })

    describe('permission to edit any chapter (edit_any_chapter)', () => {
      it('lets a user with only edit_any_chapter update the chapter of another user', async () => {
        const { chapter } = await ownerSetup()
        const user = await loginWithPermissions('edit_any_chapter')

        const res = await patch(chapter.id, user.cookieHeader, {
          name: 'Edited by any'
        })

        expect(res.status).toBe(200)
        expect((await stored(chapter.id))?.name).toBe('Edited by any')
      })

      it('returns 404 for an unknown id when the user can edit any chapter', async () => {
        const user = await loginWithPermissions('edit_any_chapter')

        const res = await patch(randomUUID(), user.cookieHeader, {
          name: 'Renamed'
        })

        expect(res.status).toBe(404)
      })

      it('rejects a user with only delete_any_chapter with 403 (the permission of another route)', async () => {
        const { chapter } = await ownerSetup()
        const user = await loginWithPermissions('delete_any_chapter')

        const res = await patch(chapter.id, user.cookieHeader, {
          name: 'Hijacked'
        })

        expect(res.status).toBe(403)
        expect((await stored(chapter.id))?.name).toBe('Original name')
      })

      // edit_chapter alone only works on the user's own chapters: the "any"
      // permissions of the other routes must not widen it
      it('does not let edit_chapter plus delete_any_chapter and add_chapter_to_any_manga edit the chapter of another user', async () => {
        const { chapter } = await ownerSetup()
        const user = await loginWithPermissions(
          'edit_chapter',
          'delete_any_chapter',
          'add_chapter_to_any_manga'
        )

        const res = await patch(chapter.id, user.cookieHeader, {
          name: 'Hijacked'
        })

        expect(res.status).toBe(403)
        expect((await stored(chapter.id))?.name).toBe('Original name')
      })
    })

    describe('ownership of the chapter', () => {
      it('lets the owner update the chapter', async () => {
        const { owner, chapter } = await ownerSetup()

        const res = await patch(chapter.id, owner.cookieHeader, {
          name: 'Renamed'
        })

        expect(res.status).toBe(200)
        expect(res.body.status).toBe('success')
        expect(res.body.data).toEqual(
          expect.objectContaining({ id: chapter.id, name: 'Renamed' })
        )
        expect((await stored(chapter.id))?.name).toBe('Renamed')
      })

      it('rejects a user who has the permission but does not own the chapter with 403', async () => {
        const { chapter } = await ownerSetup()
        const other = await loginAsEditor()

        const res = await patch(chapter.id, other.cookieHeader, {
          name: 'Hijacked'
        })

        expect(res.status).toBe(403)
        expect((await stored(chapter.id))?.name).toBe('Original name')
      })

      it('lets an Admin update the chapter of another user', async () => {
        const { chapter } = await ownerSetup()
        const admin = await loginAsAdminWithId()

        const res = await patch(chapter.id, admin.cookieHeader, {
          name: 'Edited by admin'
        })

        expect(res.status).toBe(200)
        expect((await stored(chapter.id))?.name).toBe('Edited by admin')
      })

      it('returns 404 for an unknown id as an Admin', async () => {
        const admin = await loginAsAdminWithId()

        const res = await patch(randomUUID(), admin.cookieHeader, {
          name: 'Renamed'
        })

        expect(res.status).toBe(404)
      })

      it('returns 403 for an unknown id as a non-owner (it owns nothing)', async () => {
        const editor = await loginAsEditor()

        const res = await patch(randomUUID(), editor.cookieHeader, {
          name: 'Renamed'
        })

        expect(res.status).toBe(403)
      })

      it('returns 400 for a malformed id, before the ownership check', async () => {
        const { owner } = await ownerSetup()

        const res = await patch('not-a-uuid', owner.cookieHeader, {
          name: 'Renamed'
        })

        expect(res.status).toBe(400)
      })
    })

    describe('what can be updated', () => {
      it('updates number, slug, name and volume together', async () => {
        const { owner, chapter } = await ownerSetup()

        const res = await patch(chapter.id, owner.cookieHeader, {
          number: 7.5,
          slug: 'new-slug',
          name: 'New name',
          volume: 3
        })

        expect(res.status).toBe(200)
        expect(await stored(chapter.id)).toEqual(
          expect.objectContaining({
            number: 7.5,
            slug: 'new-slug',
            name: 'New name',
            volume: 3
          })
        )
      })

      it('keeps the fields that are not sent', async () => {
        const { owner, chapter } = await ownerSetup()

        await patch(chapter.id, owner.cookieHeader, { number: 6 })

        expect(await stored(chapter.id)).toEqual(
          expect.objectContaining({
            slug: 'original-slug',
            name: 'Original name',
            volume: 2,
            number: 6
          })
        )
      })

      it('accepts an empty body and changes nothing', async () => {
        const { owner, chapter } = await ownerSetup()

        const res = await patch(chapter.id, owner.cookieHeader, {})

        expect(res.status).toBe(200)
        expect(await stored(chapter.id)).toEqual(
          expect.objectContaining({
            slug: 'original-slug',
            name: 'Original name',
            number: 5,
            volume: 2
          })
        )
      })

      it('lets name and volume be set to null', async () => {
        const { owner, chapter } = await ownerSetup()

        const res = await patch(chapter.id, owner.cookieHeader, {
          name: null,
          volume: null
        })

        expect(res.status).toBe(200)
        expect(await stored(chapter.id)).toEqual(
          expect.objectContaining({ name: null, volume: null })
        )
      })

      it('accepts the current slug (updating a chapter to the slug it already has)', async () => {
        const { owner, chapter } = await ownerSetup()

        const res = await patch(chapter.id, owner.cookieHeader, {
          slug: 'original-slug'
        })

        expect(res.status).toBe(200)
      })

      it('does not let mangaId, userId, id, views or dates be changed', async () => {
        const { owner, mangaId, chapter } = await ownerSetup()
        const strangerId = await createUserId()
        const otherManga = await createMangaFor(owner.userId)

        const res = await patch(chapter.id, owner.cookieHeader, {
          name: 'Renamed',
          mangaId: otherManga.id,
          userId: strangerId,
          id: randomUUID(),
          views: 999,
          createdAt: '2000-01-01T00:00:00.000Z'
        })

        expect(res.status).toBe(200)

        const saved = await stored(chapter.id)
        expect(saved?.name).toBe('Renamed')
        expect(saved?.mangaId).toBe(mangaId)
        expect(saved?.userId).toBe(owner.userId)
        expect(saved?.views).toBe(0)
        expect(saved?.createdAt.toISOString()).not.toContain('2000-01-01')
      })

      it('does not touch the pages of the chapter', async () => {
        const { owner, chapter } = await ownerSetup()
        await createPage(chapter.id, { slug: 1 })

        await patch(chapter.id, owner.cookieHeader, {
          name: 'Renamed',
          pages: [{ image: 'pages/x.webp', slug: 9 }]
        })

        const pages = await pageRepository().find({
          where: { chapterId: chapter.id }
        })
        expect(pages.map((p) => p.slug)).toEqual([1])
      })
    })

    describe('validation', () => {
      it.each([
        ['a negative number', { number: -1 }],
        ['a number sent as text', { number: '5' }],
        ['a null number (the column is required)', { number: null }],
        ['a slug with uppercase letters', { slug: 'Bad Slug' }],
        ['a slug shorter than 3 characters', { slug: 'ab' }],
        ['a null slug (the column is required)', { slug: null }],
        ['a name shorter than 3 characters', { name: 'ab' }],
        ['a name that is not a string', { name: 12345 }],
        ['a volume of 0', { volume: 0 }],
        ['a decimal volume', { volume: 1.5 }]
      ])('rejects %s with 400 and changes nothing', async (_label, body) => {
        const { owner, chapter } = await ownerSetup()

        const res = await patch(chapter.id, owner.cookieHeader, body)

        expect(res.status).toBe(400)
        expect(res.body.status).toBe('fail')
        expect(await stored(chapter.id)).toEqual(
          expect.objectContaining({
            slug: 'original-slug',
            name: 'Original name',
            number: 5,
            volume: 2
          })
        )
      })

      it('rejects a slug already used by another chapter of the manga with 400', async () => {
        const { owner, mangaId, chapter } = await ownerSetup()
        await createChapter({
          mangaId,
          userId: owner.userId,
          slug: 'taken-slug',
          number: 6
        })

        const res = await patch(chapter.id, owner.cookieHeader, {
          slug: 'taken-slug'
        })

        expect(res.status).toBe(400)
        expect((await stored(chapter.id))?.slug).toBe('original-slug')
      })

      it('allows a slug that another manga uses', async () => {
        const { owner, chapter } = await ownerSetup()
        const otherManga = await createMangaFor(owner.userId)
        await createChapter({
          mangaId: otherManga.id,
          userId: owner.userId,
          slug: 'used-elsewhere'
        })

        const res = await patch(chapter.id, owner.cookieHeader, {
          slug: 'used-elsewhere'
        })

        expect(res.status).toBe(200)
      })
    })
  })

  // ───────────────────────────── DELETE /chapters/:id ─────────────────────────────
  describe('DELETE /chapters/:id', () => {
    const remove = (id: string, cookie?: string) => {
      const req = request(app).delete(`${CHAPTER_BASE}/${id}`)
      return cookie ? req.set('Cookie', cookie) : req
    }

    it('rejects an unauthenticated request with 401', async () => {
      const { chapter } = await ownerSetup()

      const res = await remove(chapter.id)

      expect(res.status).toBe(401)
      expect(await stored(chapter.id)).not.toBeNull()
    })

    it('rejects a user without the delete_chapter permission with 403', async () => {
      const { chapter } = await ownerSetup()
      const user = await loginAsPlainUser()

      const res = await remove(chapter.id, user.cookieHeader)

      expect(res.status).toBe(403)
      expect(await stored(chapter.id)).not.toBeNull()
    })

    it('rejects a user who has the permission but does not own the chapter with 403', async () => {
      const { chapter } = await ownerSetup()
      const other = await loginAsEditor()

      const res = await remove(chapter.id, other.cookieHeader)

      expect(res.status).toBe(403)
      expect(await stored(chapter.id)).not.toBeNull()
    })

    describe('permission to delete any chapter (delete_any_chapter)', () => {
      it('lets a user with only delete_any_chapter delete the chapter of another user', async () => {
        const { chapter } = await ownerSetup()
        const user = await loginWithPermissions('delete_any_chapter')

        const res = await remove(chapter.id, user.cookieHeader)

        expect(res.status).toBe(204)
        expect(await stored(chapter.id)).toBeNull()
      })

      it('returns 404 for an unknown id when the user can delete any chapter', async () => {
        const user = await loginWithPermissions('delete_any_chapter')

        const res = await remove(randomUUID(), user.cookieHeader)

        expect(res.status).toBe(404)
      })

      it('rejects a user with only edit_any_chapter with 403 (the permission of another route)', async () => {
        const { chapter } = await ownerSetup()
        const user = await loginWithPermissions('edit_any_chapter')

        const res = await remove(chapter.id, user.cookieHeader)

        expect(res.status).toBe(403)
        expect(await stored(chapter.id)).not.toBeNull()
      })

      // delete_chapter alone only works on the user's own chapters: the "any"
      // permissions of the other routes must not widen it
      it('does not let delete_chapter plus edit_any_chapter and add_chapter_to_any_manga delete the chapter of another user', async () => {
        const { chapter } = await ownerSetup()
        const user = await loginWithPermissions(
          'delete_chapter',
          'edit_any_chapter',
          'add_chapter_to_any_manga'
        )

        const res = await remove(chapter.id, user.cookieHeader)

        expect(res.status).toBe(403)
        expect(await stored(chapter.id)).not.toBeNull()
      })
    })

    it('deletes the chapter for its owner and returns 204 without a body', async () => {
      const { owner, chapter } = await ownerSetup()

      const res = await remove(chapter.id, owner.cookieHeader)

      expect(res.status).toBe(204)
      expect(res.body).toEqual({})
      expect(await stored(chapter.id)).toBeNull()

      const read = await request(app).get(`${CHAPTER_BASE}/${chapter.id}`)
      expect(read.status).toBe(404)
    })

    it('deletes the pages of the chapter with it (cascade)', async () => {
      const { owner, chapter } = await ownerSetup()
      await createPage(chapter.id, { slug: 1 })
      await createPage(chapter.id, { slug: 2 })

      await remove(chapter.id, owner.cookieHeader)

      expect(
        await pageRepository().find({ where: { chapterId: chapter.id } })
      ).toHaveLength(0)
    })

    it('does not delete the other chapters of the manga', async () => {
      const { owner, mangaId, chapter } = await ownerSetup()
      const sibling = await createChapter({
        mangaId,
        userId: owner.userId,
        slug: 'sibling',
        number: 6
      })

      await remove(chapter.id, owner.cookieHeader)

      expect(await stored(sibling.id)).not.toBeNull()
    })

    it('lets an Admin delete the chapter of another user', async () => {
      const { chapter } = await ownerSetup()
      const admin = await loginAsAdminWithId()

      const res = await remove(chapter.id, admin.cookieHeader)

      expect(res.status).toBe(204)
      expect(await stored(chapter.id)).toBeNull()
    })

    it('returns 404 when an Admin deletes the same chapter twice', async () => {
      const { chapter } = await ownerSetup()
      const admin = await loginAsAdminWithId()

      await remove(chapter.id, admin.cookieHeader)
      const second = await remove(chapter.id, admin.cookieHeader)

      expect(second.status).toBe(404)
    })

    it('returns 404 for an unknown id as an Admin', async () => {
      const admin = await loginAsAdminWithId()

      const res = await remove(randomUUID(), admin.cookieHeader)

      expect(res.status).toBe(404)
    })

    it('returns 400 for a malformed id', async () => {
      const { owner } = await ownerSetup()

      const res = await remove('not-a-uuid', owner.cookieHeader)

      expect(res.status).toBe(400)
    })
  })
})
