import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue } from '../setup/waitForMailJob'
import {
  AUTH_BASE,
  signupVerifyAndLogin,
  getCookieValue,
  craftToken,
  secrets
} from '../helpers/auth.helpers'
import { userRepository } from '../../features/user/user.module'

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

  it('rejects a refresh token signed with the WRONG secret', async () => {
    const { setCookie } = await signupVerifyAndLogin()
    const realToken = getCookieValue(setCookie, 'refreshToken')!
    const payload = JSON.parse(
      Buffer.from(realToken.split('.')[1], 'base64url').toString()
    )

    const forged = craftToken(
      { id: payload.id, family: payload.family },
      'not-the-real-refresh-secret'
    )

    const res = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${forged}`)

    expect(res.status).toBe(403)
  })

  it('rejects an EXPIRED refresh token (correct secret, past expiry)', async () => {
    const { setCookie } = await signupVerifyAndLogin()
    const realToken = getCookieValue(setCookie, 'refreshToken')!
    const payload = JSON.parse(
      Buffer.from(realToken.split('.')[1], 'base64url').toString()
    )

    const expired = craftToken(
      { id: payload.id, family: payload.family },
      secrets().refresh,
      -60
    )

    const res = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${expired}`)

    expect(res.status).toBe(401)
  })

  it('rejects an ACCESS token used in place of a refresh token', async () => {
    // Different purpose, different secret — must not be interchangeable
    // even though both are otherwise well-formed JWTs.
    const { setCookie } = await signupVerifyAndLogin()
    const accessToken = getCookieValue(setCookie, 'accessToken')!

    const res = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${accessToken}`)

    expect(res.status).toBe(403)
  })

  it('returns 404 for a validly-signed refresh token referencing a user that does not exist', async () => {
    const orphan = craftToken(
      { id: '00000000-0000-0000-0000-000000000000', family: 'ghost-family' },
      secrets().refresh
    )

    const res = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${orphan}`)

    expect(res.status).toBe(404)
  })

  it('does not 500 given a garbage refresh cookie', async () => {
    const res = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', 'refreshToken=not-even-a-jwt-at-all')

    expect(res.status).toBeLessThan(500)
  })

  it('supports several sequential refreshes in a row, each using the immediately-prior token', async () => {
    const { setCookie } = await signupVerifyAndLogin()
    let currentRefreshToken = getCookieValue(setCookie, 'refreshToken')!

    for (let i = 0; i < 3; i++) {
      const res = await request(app)
        .get(`${AUTH_BASE}/refresh`)
        .set('Cookie', `refreshToken=${currentRefreshToken}`)

      expect(res.status).toBe(200)

      const nextSetCookie = res.headers['set-cookie'] as unknown as string[]
      const nextToken = getCookieValue(nextSetCookie, 'refreshToken')
      expect(nextToken).toBeTruthy()
      expect(nextToken).not.toBe(currentRefreshToken)
      currentRefreshToken = nextToken!
    }
  })

  it('rotates refreshTokenFamily on each refresh (stored value changes in the DB)', async () => {
    const { user, setCookie } = await signupVerifyAndLogin()
    const refreshToken = getCookieValue(setCookie, 'refreshToken')!

    const before = await userRepository.findOne({
      where: { email: user.email }
    })

    await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${refreshToken}`)

    const after = await userRepository.findOne({ where: { email: user.email } })

    expect(after?.refreshTokenFamily).not.toBe(before?.refreshTokenFamily)
  })
})
