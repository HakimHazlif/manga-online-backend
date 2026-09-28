import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue } from '../setup/waitForMailJob'
import {
  AUTH_BASE,
  signupVerifyAndLogin,
  toCookieHeader,
  getCookieValue
} from '../helpers/auth.helpers'

describe('GET /refresh', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('returns 401 with no refresh token cookie at all', async () => {
    const res = await request(app).get(`${AUTH_BASE}/refresh`)

    expect(res.status).toBe(401)
  })

  it('returns 401 with a garbage refresh token', async () => {
    const res = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', 'refreshToken=not-a-real-token')

    expect(res.status).toBe(401)
  })

  it('issues new session cookies given a valid refresh token', async () => {
    const { setCookie } = await signupVerifyAndLogin()
    const refreshToken = getCookieValue(setCookie, 'refreshToken')

    const res = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${refreshToken}`)

    expect(res.status).toBe(200)

    const newSetCookie = res.headers['set-cookie'] as unknown as string[]
    expect(newSetCookie.some((c) => c.startsWith('accessToken='))).toBe(true)
    expect(newSetCookie.some((c) => c.startsWith('refreshToken='))).toBe(true)
  })

  it('rotates the refresh token — the old one no longer works after a refresh', async () => {
    const { setCookie } = await signupVerifyAndLogin()
    const oldRefreshToken = getCookieValue(setCookie, 'refreshToken')

    await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${oldRefreshToken}`)

    const reuseAttempt = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${oldRefreshToken}`)

    // Reuse of an already-rotated refresh token is treated as a
    // possible theft/replay attempt, not a normal expiry — 403, and it
    // clears refresh tokens entirely (asserted below).
    expect(reuseAttempt.status).toBe(403)
  })

  it('invalidates the NEW token too once reuse of an old token is detected', async () => {
    const { setCookie } = await signupVerifyAndLogin()
    const firstRefreshToken = getCookieValue(setCookie, 'refreshToken')

    const rotateRes = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${firstRefreshToken}`)
    const rotatedSetCookie = rotateRes.headers[
      'set-cookie'
    ] as unknown as string[]
    const secondRefreshToken = getCookieValue(rotatedSetCookie, 'refreshToken')

    // Trigger reuse detection with the stale first token.
    await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${firstRefreshToken}`)

    // The second (rotated, otherwise still-valid-looking) token should
    // now ALSO be rejected, since clearRefreshTokensFromDB wipes the
    // stored token entirely rather than just rolling back one step.
    const secondTokenAttempt = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${secondRefreshToken}`)

    expect(secondTokenAttempt.status).not.toBe(200)
  })

  it('invalidates a previous session refresh token when a new login occurs', async () => {
    const { user, setCookie } = await signupVerifyAndLogin()
    const firstRefreshToken = getCookieValue(setCookie, 'refreshToken')

    // A second, independent login overwrites the stored refresh token.
    await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })

    const staleAttempt = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${firstRefreshToken}`)

    expect(staleAttempt.status).not.toBe(200)
  })
})
