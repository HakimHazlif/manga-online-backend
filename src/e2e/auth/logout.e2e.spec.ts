import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue } from '../setup/waitForMailJob'
import { AUTH_BASE, signupVerifyAndLogin } from '../helpers/auth.helpers'

describe('GET /logout', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  /**
   * ⚠️ FLAGGED LIKELY BUG, not silently worked around: `/logout` is
   * registered in auth.route.ts BEFORE `router.use(authController.authProtect)`,
   * so no middleware ever populates `req.user` for this route — logged
   * in or not. `AuthController.logout`'s own `if (!user) throw new AppError(...)`
   * therefore fires unconditionally. This test asserts the CURRENT
   * actual behavior (documenting it), not the behavior a "logout"
   * endpoint should presumably have. If this gets fixed (moving the
   * route after authProtect, or applying it directly to this route),
   * this test will need updating to expect 200 instead.
   */
  it('currently returns 404 even with a valid session, due to route ordering', async () => {
    const { cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .get(`${AUTH_BASE}/logout`)
      .set('Cookie', cookieHeader)

    expect(res.status).toBe(404)
  })

  it('returns 404 with no session at all', async () => {
    const res = await request(app).get(`${AUTH_BASE}/logout`)

    expect(res.status).toBe(404)
  })
})
