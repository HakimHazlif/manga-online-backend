import request from 'supertest'
import { app } from '../../app'
import { clearMailQueue } from '../setup/waitForMailJob'
import {
  createUserId,
  loginAsAdminWithId,
  loginAsPlainUser,
  loginWithPermissions
} from '../helpers/chapter.helpers'
import { userRepository } from '../../features/user/user.module'

const USERS_BASE = '/api/v4/users'

describe('Dashboard users endpoints', () => {
  beforeEach(async () => {
    await clearMailQueue()
  })

  describe('GET /users', () => {
    it('rejects a user without view_users with 403', async () => {
      const user = await loginWithPermissions('edit_users', 'delete_users')

      const res = await request(app)
        .get(USERS_BASE)
        .set('Cookie', user.cookieHeader)

      expect(res.status).toBe(403)
    })

    it('lists users with safe fields only', async () => {
      const viewer = await loginWithPermissions('view_users')

      const res = await request(app)
        .get(USERS_BASE)
        .set('Cookie', viewer.cookieHeader)

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBeGreaterThan(0)

      for (const user of res.body.data) {
        expect(user).toEqual(
          expect.objectContaining({
            id: expect.any(String),
            status: expect.any(String)
          })
        )
        expect(user).not.toHaveProperty('password')
        expect(user).not.toHaveProperty('refreshToken')
        expect(user).not.toHaveProperty('passwordResetToken')
        expect(user).not.toHaveProperty('verificationToken')
      }
    })

    it('filters by status', async () => {
      const viewer = await loginWithPermissions('view_users')

      const res = await request(app)
        .get(`${USERS_BASE}?status=banned`)
        .set('Cookie', viewer.cookieHeader)

      expect(res.status).toBe(200)
      for (const user of res.body.data) expect(user.status).toBe('banned')
    })
  })

  describe('PATCH /users/:id/status', () => {
    it('needs edit_users (delete_users is not enough)', async () => {
      const actor = await loginWithPermissions('delete_users', 'view_users')
      const targetId = await createUserId()

      const res = await request(app)
        .patch(`${USERS_BASE}/${targetId}/status`)
        .set('Cookie', actor.cookieHeader)
        .send({ status: 'banned' })

      expect(res.status).toBe(403)
    })

    it('rejects a status outside the enum with 400', async () => {
      const actor = await loginWithPermissions('edit_users')
      const targetId = await createUserId()

      const res = await request(app)
        .patch(`${USERS_BASE}/${targetId}/status`)
        .set('Cookie', actor.cookieHeader)
        .send({ status: 'super' })

      expect(res.status).toBe(400)
    })

    it('bans and reactivates a regular user', async () => {
      const actor = await loginWithPermissions('edit_users')
      const targetId = await createUserId()

      const banned = await request(app)
        .patch(`${USERS_BASE}/${targetId}/status`)
        .set('Cookie', actor.cookieHeader)
        .send({ status: 'banned' })

      expect(banned.status).toBe(200)
      expect(banned.body.data.status).toBe('banned')

      const active = await request(app)
        .patch(`${USERS_BASE}/${targetId}/status`)
        .set('Cookie', actor.cookieHeader)
        .send({ status: 'active' })

      expect(active.status).toBe(200)
      expect(active.body.data.status).toBe('active')
    })

    it('never changes the status of an ADMIN, not even for an ADMIN', async () => {
      const admin = await loginAsAdminWithId()
      const actor = await loginWithPermissions('edit_users')
      const adminId = admin.userId

      const byEditor = await request(app)
        .patch(`${USERS_BASE}/${adminId}/status`)
        .set('Cookie', actor.cookieHeader)
        .send({ status: 'banned' })

      expect(byEditor.status).toBe(403)

      const viaAdmin = await request(app)
        .patch(`${USERS_BASE}/${adminId}/status`)
        .set('Cookie', admin.cookieHeader)
        .send({ status: 'banned' })

      expect(viaAdmin.status).toBe(403)

      const stored = await userRepository.findOneBy({ id: adminId })
      expect(stored?.status).toBe('active')
    })

    it('refuses to change the own status', async () => {
      const actor = await loginWithPermissions('edit_users')

      const res = await request(app)
        .patch(`${USERS_BASE}/${actor.userId}/status`)
        .set('Cookie', actor.cookieHeader)
        .send({ status: 'banned' })

      expect(res.status).toBe(403)
    })
  })

  describe('DELETE /users/:id', () => {
    it('needs delete_users (edit_users is not enough)', async () => {
      const actor = await loginWithPermissions('edit_users', 'view_users')
      const targetId = await createUserId()

      const res = await request(app)
        .delete(`${USERS_BASE}/${targetId}`)
        .set('Cookie', actor.cookieHeader)

      expect(res.status).toBe(403)
    })

    it('removes a regular user from the database', async () => {
      const actor = await loginWithPermissions('delete_users')
      const targetId = await createUserId()

      const res = await request(app)
        .delete(`${USERS_BASE}/${targetId}`)
        .set('Cookie', actor.cookieHeader)

      expect(res.status).toBe(204)
      expect(await userRepository.findOneBy({ id: targetId })).toBeNull()
    })

    it('never deletes an ADMIN', async () => {
      const admin = await loginAsAdminWithId()
      const actor = await loginWithPermissions('delete_users')

      const res = await request(app)
        .delete(`${USERS_BASE}/${admin.userId}`)
        .set('Cookie', actor.cookieHeader)

      expect(res.status).toBe(403)
      expect(
        await userRepository.findOneBy({ id: admin.userId })
      ).not.toBeNull()
    })

    it('refuses a plain user', async () => {
      const plain = await loginAsPlainUser()
      const targetId = await createUserId()

      const res = await request(app)
        .delete(`${USERS_BASE}/${targetId}`)
        .set('Cookie', plain.cookieHeader)

      expect(res.status).toBe(403)
    })
  })
})
