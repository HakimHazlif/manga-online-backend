import request from 'supertest'
import { randomUUID } from 'crypto'
import { app } from '../../app'
import { clearMailQueue } from '../setup/waitForMailJob'
import {
  PAGE_BASE,
  createChapter,
  createMangaFor,
  createPage,
  loginAsAdminWithId,
  loginAsEditor,
  loginAsPlainUser,
  pageRepository,
  validPageBody
} from '../helpers/chapter.helpers'

type Row = Record<string, unknown>

/** An editor (permission edit_chapter) with a chapter of their own. */
async function setup() {
  const editor = await loginAsEditor()
  const manga = await createMangaFor(editor.userId)
  const chapter = await createChapter({
    mangaId: manga.id,
    userId: editor.userId
  })

  return { editor, chapterId: chapter.id }
}

const stored = (id: string) => pageRepository().findOneBy({ id })

describe('Page endpoints', () => {
  beforeEach(async () => {
    await clearMailQueue()
  })

  // ───────────────────────────── POST /pages ─────────────────────────────
  describe('POST /pages', () => {
    it('rejects an unauthenticated request with 401', async () => {
      const { chapterId } = await setup()

      const res = await request(app)
        .post(PAGE_BASE)
        .send(validPageBody(chapterId))

      expect(res.status).toBe(401)
    })

    it('rejects a user without the edit_chapter permission with 403', async () => {
      const { chapterId } = await setup()
      const user = await loginAsPlainUser()

      const res = await request(app)
        .post(PAGE_BASE)
        .set('Cookie', user.cookieHeader)
        .send(validPageBody(chapterId))

      expect(res.status).toBe(403)
      expect(
        await pageRepository().find({ where: { chapterId } })
      ).toHaveLength(0)
    })

    it('creates a page and returns 201 with its fields', async () => {
      const { editor, chapterId } = await setup()
      const body = validPageBody(chapterId, { slug: 3 })

      const res = await request(app)
        .post(PAGE_BASE)
        .set('Cookie', editor.cookieHeader)
        .send(body)

      expect(res.status).toBe(201)
      expect(res.body.status).toBe('success')
      expect(res.body.data).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          image: body.image,
          slug: 3,
          external: false
        })
      )

      const saved = await stored(res.body.data.id)
      expect(saved).toEqual(
        expect.objectContaining({ chapterId, slug: 3, image: body.image })
      )
    })

    it('lets an Admin create a page too', async () => {
      const { chapterId } = await setup()
      const admin = await loginAsAdminWithId()

      const res = await request(app)
        .post(PAGE_BASE)
        .set('Cookie', admin.cookieHeader)
        .send(validPageBody(chapterId))

      expect(res.status).toBe(201)
    })

    it('stores external as false when it is not sent', async () => {
      const { editor, chapterId } = await setup()

      const res = await request(app)
        .post(PAGE_BASE)
        .set('Cookie', editor.cookieHeader)
        .send(validPageBody(chapterId, { external: undefined }))

      expect(res.status).toBe(201)
      expect(res.body.data.external).toBe(false)
    })

    it('accepts a slug sent as digits in a string and stores a number', async () => {
      const { editor, chapterId } = await setup()

      const res = await request(app)
        .post(PAGE_BASE)
        .set('Cookie', editor.cookieHeader)
        .send(validPageBody(chapterId, { slug: '12' }))

      expect(res.status).toBe(201)
      expect(res.body.data.slug).toBe(12)
    })

    it('does not let the client choose the id', async () => {
      const { editor, chapterId } = await setup()
      const forgedId = randomUUID()

      const res = await request(app)
        .post(PAGE_BASE)
        .set('Cookie', editor.cookieHeader)
        .send({ ...validPageBody(chapterId), id: forgedId })

      expect(res.status).toBe(201)
      expect(res.body.data.id).not.toBe(forgedId)
    })

    it('makes the new page appear in the chapter, in order', async () => {
      const { editor, chapterId } = await setup()

      for (const slug of [10, 2, 1])
        await request(app)
          .post(PAGE_BASE)
          .set('Cookie', editor.cookieHeader)
          .send(validPageBody(chapterId, { slug }))

      const res = await request(app).get(`/api/v4/chapters/${chapterId}`)

      expect(res.body.data.pages.map((p: Row) => p.slug)).toEqual([1, 2, 10])
    })

    describe('the image', () => {
      const create = async (override: Row) => {
        const { editor, chapterId } = await setup()

        const res = await request(app)
          .post(PAGE_BASE)
          .set('Cookie', editor.cookieHeader)
          .send(validPageBody(chapterId, override))

        return { res, chapterId }
      }

      it.each([
        [
          'an internal path',
          { image: 'chapters/one/001.webp', external: false }
        ],
        [
          'an internal path without the external flag',
          { image: 'pages/a-b_c.png' }
        ],
        [
          'an https URL when external is true',
          { image: 'https://cdn.example.com/a.webp', external: true }
        ],
        [
          'an http URL when external is true',
          { image: 'http://cdn.example.com/a.webp', external: true }
        ],
        ['an image of exactly 2 characters', { image: 'ab', external: false }]
      ])('accepts %s', async (_label, override) => {
        const { res } = await create(override)

        expect(res.status).toBe(201)
      })

      it.each([
        [
          'javascript: when external is true',
          { image: 'javascript:alert(1)', external: true }
        ],
        [
          'a data: URI when external is true',
          { image: 'data:text/html;base64,PHNjcmlwdD4=', external: true }
        ],
        [
          'a file: URL when external is true',
          { image: 'file:///etc/passwd', external: true }
        ],
        [
          'an ftp: URL when external is true',
          { image: 'ftp://example.com/a.webp', external: true }
        ],
        [
          'text that is not a URL when external is true',
          { image: 'pages/a.webp', external: true }
        ],
        [
          'a URL when external is false',
          { image: 'https://cdn.example.com/a.webp', external: false }
        ],
        [
          'a URL when external is not sent',
          { image: 'https://cdn.example.com/a.webp', external: undefined }
        ],
        [
          'javascript: when external is false',
          { image: 'javascript:alert(1)', external: false }
        ],
        [
          'a protocol-relative path (//host/x)',
          { image: '//evil.example.com/a.webp', external: false }
        ],
        [
          'a path with ..',
          { image: 'pages/../../secret.webp', external: false }
        ],
        ['a path with spaces', { image: 'pages/a b.webp', external: false }],
        ['an image of 1 character', { image: 'a', external: false }],
        [
          'an image longer than 250 characters',
          { image: 'a'.repeat(251), external: false }
        ],
        ['an empty image', { image: '' }],
        ['a missing image', { image: undefined }],
        ['an image that is not a string', { image: 12345 }]
      ])('rejects %s with 400', async (_label, override) => {
        const { res, chapterId } = await create(override)

        expect(res.status).toBe(400)
        expect(res.body.status).toBe('fail')
        expect(
          await pageRepository().find({ where: { chapterId } })
        ).toHaveLength(0)
      })
    })

    describe('validation', () => {
      it.each([
        ['a missing slug', { slug: undefined }],
        ['a negative slug', { slug: -1 }],
        ['a decimal slug', { slug: 1.5 }],
        ['a slug that is not a number', { slug: 'abc' }],
        ['a slug of text and digits', { slug: '1a' }],
        ['a non-boolean external', { external: 'yes' }],
        ['an external of 1 (a number)', { external: 1 }],
        ['a missing chapterId', { chapterId: undefined }],
        ['a chapterId that is not a UUID', { chapterId: 'not-a-uuid' }]
      ])('rejects %s with 400', async (_label, override) => {
        const { editor, chapterId } = await setup()

        const res = await request(app)
          .post(PAGE_BASE)
          .set('Cookie', editor.cookieHeader)
          .send(validPageBody(chapterId, override))

        expect(res.status).toBe(400)
        expect(res.body.status).toBe('fail')
      })

      it('rejects an empty body with 400', async () => {
        const { editor } = await setup()

        const res = await request(app)
          .post(PAGE_BASE)
          .set('Cookie', editor.cookieHeader)
          .send({})

        expect(res.status).toBe(400)
      })

      it('rejects a chapter that does not exist with 409 (foreign key)', async () => {
        const { editor } = await setup()

        const res = await request(app)
          .post(PAGE_BASE)
          .set('Cookie', editor.cookieHeader)
          .send(validPageBody(randomUUID()))

        expect(res.status).toBe(409)
      })

      it('treats injection-style text as plain data, never a 500', async () => {
        const { editor, chapterId } = await setup()

        const res = await request(app)
          .post(PAGE_BASE)
          .set('Cookie', editor.cookieHeader)
          .send(validPageBody(chapterId, { image: "x'); DROP TABLE page;--" }))

        expect(res.status).toBe(400)
      })
    })

    describe('page number uniqueness (a number is unique inside its chapter)', () => {
      it('rejects a second page with the same number in the same chapter with 400', async () => {
        const { editor, chapterId } = await setup()
        await createPage(chapterId, { slug: 4 })

        const res = await request(app)
          .post(PAGE_BASE)
          .set('Cookie', editor.cookieHeader)
          .send(validPageBody(chapterId, { slug: 4 }))

        expect(res.status).toBe(400)
        expect(
          await pageRepository().find({ where: { chapterId } })
        ).toHaveLength(1)
      })

      it('allows the same number in another chapter', async () => {
        const { editor, chapterId } = await setup()
        const manga = await createMangaFor(editor.userId)
        const other = await createChapter({
          mangaId: manga.id,
          userId: editor.userId
        })
        await createPage(other.id, { slug: 4 })

        const res = await request(app)
          .post(PAGE_BASE)
          .set('Cookie', editor.cookieHeader)
          .send(validPageBody(chapterId, { slug: 4 }))

        expect(res.status).toBe(201)
      })

      it('lets two simultaneous requests with the same number succeed only once', async () => {
        const { editor, chapterId } = await setup()
        const body = validPageBody(chapterId, { slug: 8 })

        const [a, b] = await Promise.all([
          request(app)
            .post(PAGE_BASE)
            .set('Cookie', editor.cookieHeader)
            .send(body),
          request(app)
            .post(PAGE_BASE)
            .set('Cookie', editor.cookieHeader)
            .send(body)
        ])

        expect([a.status, b.status].sort()).toEqual([201, 400])
      })
    })

    // The page routes check the permission but not who owns the chapter.
    it.todo('rejects a page for a chapter the user does not own with 403')
  })

  // ───────────────────────────── GET /pages/:id ─────────────────────────────
  describe('GET /pages/:id', () => {
    it('is public and returns the page', async () => {
      const { chapterId } = await setup()
      const page = await createPage(chapterId, {
        slug: 5,
        image: 'pages/five.webp',
        external: false
      })

      const res = await request(app).get(`${PAGE_BASE}/${page.id}`)

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('success')
      expect(res.body.data).toEqual(
        expect.objectContaining({
          id: page.id,
          image: 'pages/five.webp',
          slug: 5,
          external: false
        })
      )
    })

    it('returns an external page with its URL', async () => {
      const { chapterId } = await setup()
      const page = await createPage(chapterId, {
        image: 'https://cdn.example.com/a.webp',
        external: true
      })

      const res = await request(app).get(`${PAGE_BASE}/${page.id}`)

      expect(res.body.data.external).toBe(true)
      expect(res.body.data.image).toBe('https://cdn.example.com/a.webp')
    })

    it('returns 404 for an unknown id', async () => {
      const res = await request(app).get(`${PAGE_BASE}/${randomUUID()}`)

      expect(res.status).toBe(404)
      expect(res.body.status).toBe('fail')
    })

    it('returns 400 for a malformed id', async () => {
      const res = await request(app).get(`${PAGE_BASE}/not-a-uuid`)

      expect(res.status).toBe(400)
    })
  })

  // ───────────────────────────── PATCH /pages/:id ─────────────────────────────
  describe('PATCH /pages/:id', () => {
    const patch = (id: string, cookie: string | undefined, body: Row) => {
      const req = request(app).patch(`${PAGE_BASE}/${id}`)
      return (cookie ? req.set('Cookie', cookie) : req).send(body)
    }

    async function pageSetup() {
      const { editor, chapterId } = await setup()
      const page = await createPage(chapterId, {
        slug: 1,
        image: 'pages/original.webp',
        external: false
      })

      return { editor, chapterId, page }
    }

    it('rejects an unauthenticated request with 401', async () => {
      const { page } = await pageSetup()

      const res = await patch(page.id, undefined, { slug: 2 })

      expect(res.status).toBe(401)
      expect((await stored(page.id))?.slug).toBe(1)
    })

    it('rejects a user without the edit_chapter permission with 403', async () => {
      const { page } = await pageSetup()
      const user = await loginAsPlainUser()

      const res = await patch(page.id, user.cookieHeader, { slug: 2 })

      expect(res.status).toBe(403)
      expect((await stored(page.id))?.slug).toBe(1)
    })

    it('updates the number', async () => {
      const { editor, page } = await pageSetup()

      const res = await patch(page.id, editor.cookieHeader, { slug: 7 })

      expect(res.status).toBe(200)
      expect(res.body.data).toEqual(
        expect.objectContaining({ id: page.id, slug: 7 })
      )
      expect((await stored(page.id))?.slug).toBe(7)
    })

    it('updates the image together with external', async () => {
      const { editor, page } = await pageSetup()

      const res = await patch(page.id, editor.cookieHeader, {
        image: 'https://cdn.example.com/new.webp',
        external: true
      })

      expect(res.status).toBe(200)
      expect(await stored(page.id)).toEqual(
        expect.objectContaining({
          image: 'https://cdn.example.com/new.webp',
          external: true
        })
      )
    })

    it('updates only external', async () => {
      const { editor, page } = await pageSetup()

      const res = await patch(page.id, editor.cookieHeader, { external: true })

      expect(res.status).toBe(200)
      expect((await stored(page.id))?.external).toBe(true)
    })

    it('keeps the fields that are not sent', async () => {
      const { editor, page } = await pageSetup()

      await patch(page.id, editor.cookieHeader, { slug: 9 })

      expect(await stored(page.id)).toEqual(
        expect.objectContaining({
          image: 'pages/original.webp',
          external: false,
          slug: 9
        })
      )
    })

    it('accepts an empty body and changes nothing', async () => {
      const { editor, page } = await pageSetup()

      const res = await patch(page.id, editor.cookieHeader, {})

      expect(res.status).toBe(200)
      expect(await stored(page.id)).toEqual(
        expect.objectContaining({ slug: 1, image: 'pages/original.webp' })
      )
    })

    it('does not let the chapter or the id be changed', async () => {
      const { editor, chapterId, page } = await pageSetup()
      const manga = await createMangaFor(editor.userId)
      const otherChapter = await createChapter({
        mangaId: manga.id,
        userId: editor.userId
      })

      const res = await patch(page.id, editor.cookieHeader, {
        slug: 3,
        chapterId: otherChapter.id,
        id: randomUUID()
      })

      expect(res.status).toBe(200)

      const saved = await stored(page.id)
      expect(saved?.slug).toBe(3)
      expect(saved?.chapterId).toBe(chapterId)
    })

    it.each([
      [
        'javascript: when external is true',
        { image: 'javascript:alert(1)', external: true }
      ],
      [
        'a URL when external is false',
        { image: 'https://cdn.example.com/a.webp', external: false }
      ],
      ['a path with ..', { image: 'pages/../x.webp', external: false }],
      ['an image of 1 character', { image: 'a', external: false }],
      ['an image that is not a string', { image: 12345, external: false }],
      ['slug less than 0', { slug: -1 }],
      ['a decimal slug', { slug: 1.5 }],
      ['a slug that is not a number', { slug: 'abc' }],
      ['a non-boolean external', { external: 'yes' }]
    ])('rejects %s with 400 and changes nothing', async (_label, body) => {
      const { editor, page } = await pageSetup()

      const res = await patch(page.id, editor.cookieHeader, body)

      expect(res.status).toBe(400)
      expect(await stored(page.id)).toEqual(
        expect.objectContaining({
          slug: 1,
          image: 'pages/original.webp',
          external: false
        })
      )
    })

    it('rejects a number already used by another page of the chapter with 400', async () => {
      const { editor, chapterId, page } = await pageSetup()
      await createPage(chapterId, { slug: 2 })

      const res = await patch(page.id, editor.cookieHeader, { slug: 2 })

      expect(res.status).toBe(400)
      expect((await stored(page.id))?.slug).toBe(1)
    })

    it('returns 404 for an unknown id', async () => {
      const { editor } = await setup()

      const res = await patch(randomUUID(), editor.cookieHeader, { slug: 2 })

      expect(res.status).toBe(404)
    })

    it('returns 400 for a malformed id', async () => {
      const { editor } = await setup()

      const res = await patch('not-a-uuid', editor.cookieHeader, { slug: 2 })

      expect(res.status).toBe(400)
    })
  })

  // ───────────────────────────── DELETE /pages/:id ─────────────────────────────
  describe('DELETE /pages/:id', () => {
    const remove = (id: string, cookie?: string) => {
      const req = request(app).delete(`${PAGE_BASE}/${id}`)
      return cookie ? req.set('Cookie', cookie) : req
    }

    it('rejects an unauthenticated request with 401', async () => {
      const { chapterId } = await setup()
      const page = await createPage(chapterId)

      const res = await remove(page.id)

      expect(res.status).toBe(401)
      expect(await stored(page.id)).not.toBeNull()
    })

    it('rejects a user without the edit_chapter permission with 403', async () => {
      const { chapterId } = await setup()
      const page = await createPage(chapterId)
      const user = await loginAsPlainUser()

      const res = await remove(page.id, user.cookieHeader)

      expect(res.status).toBe(403)
      expect(await stored(page.id)).not.toBeNull()
    })

    it('deletes the page and returns 204 without a body', async () => {
      const { editor, chapterId } = await setup()
      const page = await createPage(chapterId)

      const res = await remove(page.id, editor.cookieHeader)

      expect(res.status).toBe(204)
      expect(res.body).toEqual({})
      expect(await stored(page.id)).toBeNull()

      const read = await request(app).get(`${PAGE_BASE}/${page.id}`)
      expect(read.status).toBe(404)
    })

    it('does not delete the other pages of the chapter, nor the chapter', async () => {
      const { editor, chapterId } = await setup()
      const page = await createPage(chapterId, { slug: 1 })
      const sibling = await createPage(chapterId, { slug: 2 })

      await remove(page.id, editor.cookieHeader)

      expect(await stored(sibling.id)).not.toBeNull()

      const chapter = await request(app).get(`/api/v4/chapters/${chapterId}`)
      expect(chapter.status).toBe(200)
      expect(chapter.body.data.pages.map((p: Row) => p.slug)).toEqual([2])
    })

    it('returns 404 when the same page is deleted twice', async () => {
      const { editor, chapterId } = await setup()
      const page = await createPage(chapterId)

      await remove(page.id, editor.cookieHeader)
      const second = await remove(page.id, editor.cookieHeader)

      expect(second.status).toBe(404)
    })

    it('returns 404 for an unknown id', async () => {
      const { editor } = await setup()

      const res = await remove(randomUUID(), editor.cookieHeader)

      expect(res.status).toBe(404)
    })

    it('returns 400 for a malformed id', async () => {
      const { editor } = await setup()

      const res = await remove('not-a-uuid', editor.cookieHeader)

      expect(res.status).toBe(400)
    })
  })
})
