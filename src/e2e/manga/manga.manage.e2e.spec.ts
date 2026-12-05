import request from 'supertest'
import { app } from '../../app'
import { IManga } from '../../features/manga/manga.interface'
import { mangaRepository } from '../../features/manga/manga.module'
import { runCleanups } from '../helpers/db.helpers'
import {
  loginAsAdminWithId,
  loginAsPlainUser,
  loginWithPermissions
} from '../helpers/chapter.helpers'
import { createOwnedManga, MANGA_BASE } from '../helpers/manga.helpers'

const stored = (id: string) => mangaRepository.findOneBy({ id })

const idsOf = (body: { data: IManga[] }) => body.data.map(({ id }) => id)

describe('Manga management endpoints', () => {
  afterEach(runCleanups)

  // ───────────────────────────── GET /manga/mine ─────────────────────────────
  describe('GET /manga/mine', () => {
    it('rejects an unauthenticated request with 401', async () => {
      const res = await request(app).get(`${MANGA_BASE}/mine`)

      expect(res.status).toBe(401)
    })

    it('rejects a user without a manga permission with 403', async () => {
      const user = await loginAsPlainUser()

      const res = await request(app)
        .get(`${MANGA_BASE}/mine`)
        .set('Cookie', user.cookieHeader)

      expect(res.status).toBe(403)
    })

    it('lists only the own manga of a user with edit_manga, even when userId is sent', async () => {
      const user = await loginWithPermissions('edit_manga')
      const other = await loginWithPermissions('edit_manga')
      const own = await createOwnedManga(user.userId)
      const foreign = await createOwnedManga(other.userId)

      const res = await request(app)
        .get(`${MANGA_BASE}/mine?userId=${other.userId}`)
        .set('Cookie', user.cookieHeader)

      expect(res.status).toBe(200)
      expect(idsOf(res.body)).toEqual([own.id])
      expect(idsOf(res.body)).not.toContain(foreign.id)
    })

    it.each(['edit_any_manga', 'delete_any_manga'])(
      'lists the manga of other users for %s',
      async (permission) => {
        const user = await loginWithPermissions(permission)
        const other = await loginWithPermissions('edit_manga')
        const foreign = await createOwnedManga(other.userId)

        const res = await request(app)
          .get(`${MANGA_BASE}/mine?userId=${other.userId}`)
          .set('Cookie', user.cookieHeader)

        expect(res.status).toBe(200)
        expect(idsOf(res.body)).toEqual([foreign.id])
      }
    )

    it('paginates and sorts like GET /manga', async () => {
      const user = await loginWithPermissions('add_manga')
      const older = await createOwnedManga(user.userId, {
        createdAt: new Date('2025-01-01T00:00:00Z')
      })
      const newer = await createOwnedManga(user.userId, {
        createdAt: new Date('2025-02-01T00:00:00Z')
      })

      const res = await request(app)
        .get(
          `${MANGA_BASE}/mine?limit=1&page=1&sortBy=createdAt&sortOrder=DESC`
        )
        .set('Cookie', user.cookieHeader)

      expect(res.status).toBe(200)
      expect(idsOf(res.body)).toEqual([newer.id])
      expect(res.body.pagination.total).toBe(2)
      expect(idsOf(res.body)).not.toContain(older.id)
    })
  })

  // ───────────────────── PATCH /manga/:id with { hot } ─────────────────────
  describe('PATCH /manga/:id (hot)', () => {
    it('lets manage_hot_manga mark a manga of another user as hot', async () => {
      const owner = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(owner.userId, { hot: false })
      const manager = await loginWithPermissions('manage_hot_manga')

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', manager.cookieHeader)
        .send({ hot: true })

      expect(res.status).toBe(200)
      expect((await stored(manga.id))?.hot).toBe(true)
    })

    it('lets manage_hot_manga remove a manga from hot', async () => {
      const owner = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(owner.userId, { hot: true })
      const manager = await loginWithPermissions('manage_hot_manga')

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', manager.cookieHeader)
        .send({ hot: false })

      expect(res.status).toBe(200)
      expect((await stored(manga.id))?.hot).toBe(false)
    })

    it('does not let the owner with edit_manga change hot', async () => {
      const owner = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(owner.userId, { hot: false })

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', owner.cookieHeader)
        .send({ hot: true })

      expect(res.status).toBe(403)
      expect((await stored(manga.id))?.hot).toBe(false)
    })

    it('does not let edit_any_manga change hot', async () => {
      const owner = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(owner.userId, { hot: false })
      const editor = await loginWithPermissions('edit_any_manga')

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', editor.cookieHeader)
        .send({ hot: true })

      expect(res.status).toBe(403)
      expect((await stored(manga.id))?.hot).toBe(false)
    })

    it('does not let manage_hot_manga edit other fields', async () => {
      const owner = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(owner.userId, { hot: false })
      const manager = await loginWithPermissions('manage_hot_manga')

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', manager.cookieHeader)
        .send({ hot: true, name: 'Renamed by hot manager' })

      expect(res.status).toBe(403)
      const after = await stored(manga.id)
      expect(after?.hot).toBe(false)
      expect(after?.name).toBe(manga.name)
    })

    it('lets the owner with edit_manga and manage_hot_manga change both', async () => {
      const owner = await loginWithPermissions('edit_manga', 'manage_hot_manga')
      const manga = await createOwnedManga(owner.userId, { hot: false })

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', owner.cookieHeader)
        .send({ hot: true, name: 'Renamed and hot' })

      expect(res.status).toBe(200)
      const after = await stored(manga.id)
      expect(after?.hot).toBe(true)
      expect(after?.name).toBe('Renamed and hot')
    })

    it('rejects a non-boolean hot with 400', async () => {
      const admin = await loginAsAdminWithId()
      const manga = await createOwnedManga(admin.userId, { hot: false })

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', admin.cookieHeader)
        .send({ hot: 'yes' })

      expect(res.status).toBe(400)
      expect((await stored(manga.id))?.hot).toBe(false)
    })
  })

  // ─────────────── PATCH /manga/:id ownership (unchanged rules) ───────────────
  describe('PATCH /manga/:id (fields)', () => {
    it('lets the owner with edit_manga rename the own manga', async () => {
      const owner = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(owner.userId)

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', owner.cookieHeader)
        .send({ name: 'Renamed by owner' })

      expect(res.status).toBe(200)
      expect((await stored(manga.id))?.name).toBe('Renamed by owner')
    })

    it('does not let edit_manga rename a manga of another user', async () => {
      const owner = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(owner.userId)
      const other = await loginWithPermissions('edit_manga')

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', other.cookieHeader)
        .send({ name: 'Renamed by stranger' })

      expect(res.status).toBe(403)
      expect((await stored(manga.id))?.name).toBe(manga.name)
    })

    it('does not let edit_manga plus delete_any_manga rename a manga of another user', async () => {
      const owner = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(owner.userId)
      const other = await loginWithPermissions('edit_manga', 'delete_any_manga')

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', other.cookieHeader)
        .send({ name: 'Renamed with delete permission' })

      expect(res.status).toBe(403)
      expect((await stored(manga.id))?.name).toBe(manga.name)
    })

    it('lets edit_any_manga rename a manga of another user', async () => {
      const owner = await loginWithPermissions('edit_manga')
      const manga = await createOwnedManga(owner.userId)
      const editor = await loginWithPermissions('edit_any_manga')

      const res = await request(app)
        .patch(`${MANGA_BASE}/${manga.id}`)
        .set('Cookie', editor.cookieHeader)
        .send({ name: 'Renamed by editor' })

      expect(res.status).toBe(200)
      expect((await stored(manga.id))?.name).toBe('Renamed by editor')
    })
  })
})
