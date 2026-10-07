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

  it('returns 200 with a valid session', async () => {
    const { cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .get(`${AUTH_BASE}/logout`)
      .set('Cookie', cookieHeader)

    expect(res.status).toBe(200)
  })

  it('returns 404 with no session at all', async () => {
    const res = await request(app).get(`${AUTH_BASE}/logout`)

    expect(res.status).toBe(401)
  })

  it('does not 500 given a garbage/malformed cookie header', async () => {
    const res = await request(app)
      .get(`${AUTH_BASE}/logout`)
      .set('Cookie', 'accessToken=not-even-a-jwt; refreshToken=also-garbage')

    expect(res.status).toBeLessThan(500)
  })

  it('does not crash when called twice in a row', async () => {
    await request(app).get(`${AUTH_BASE}/logout`)
    const res = await request(app).get(`${AUTH_BASE}/logout`)

    expect(res.status).toBeLessThan(500)
  })
})
