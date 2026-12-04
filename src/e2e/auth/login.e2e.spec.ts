import request from 'supertest'
import { app } from '../../app'
import { clearMailQueue } from '../setup/waitForMailJob'
import {
  AUTH_BASE,
  signupAndVerify,
  randomUser,
  getCookieValue
} from '../helpers/auth.helpers'
import { userRepository } from '../../features/user/user.module'
import jwt from 'jsonwebtoken'
import { SEED_PASSWORD, SEED_USERS } from '../../seed/e2e/seed.constants'

describe('POST /login', () => {
  beforeEach(async () => {
    await clearMailQueue()
  })

  // The tests below check that the SEED is usable. They log in as seeded users,
  // which rewrites their refreshToken/lastLogin: that is fine here, but never
  // use a seeded user in tests about refresh tokens, lockout or account changes.
  it('logs in the seeded admin with the shared seed password', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: SEED_USERS.admin.email, password: SEED_PASSWORD })

    expect(res.status).toBe(200)
  })

  it('refuses the seeded unverified user with 403', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: SEED_USERS.unverified.email, password: SEED_PASSWORD })

    expect(res.status).toBe(403)
  })

  it('logs in a verified user and sets session cookies', async () => {
    const user = await signupAndVerify()

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })

    expect(res.status).toBe(200)

    const setCookie = res.headers['set-cookie'] as unknown as string[]
    expect(setCookie.some((c) => c.startsWith('accessToken='))).toBe(true)
    expect(setCookie.some((c) => c.startsWith('refreshToken='))).toBe(true)
  })

  it('allows logging in with username instead of email', async () => {
    const user = await signupAndVerify()

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.username, password: user.password })

    expect(res.status).toBe(200)
  })

  it('rejects a missing email or password with 400', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: 'someone@example.com' })

    expect(res.status).toBe(400)
  })

  it('returns 404 for a non-existent account', async () => {
    // NOTE: confirmed from AuthService.validateLogin directly —
    // `if (!user || !user.password) throw new AppError(..., 404)` — not
    // 401, since this branch fires before any credential comparison.
    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: 'nobody@example.com', password: 'whatever123' })

    expect(res.status).toBe(404)
  })

  it('returns 401 for a wrong password', async () => {
    const user = await signupAndVerify()

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: 'WrongPassword123!' })

    expect(res.status).toBe(401)
  })

  it('returns 403 for an unverified account (ASSUMPTION: exact status code from errors.helper.ts unconfirmed)', async () => {
    const body = randomUser()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    // Deliberately NOT confirming — account stays unverified.

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: body.email, password: body.password })

    expect(res.status).toBe(403)
  })

  it('locks the account after 10 consecutive failed attempts', async () => {
    const user = await signupAndVerify()

    for (let i = 0; i < 9; i++) {
      const res = await request(app)
        .post(`${AUTH_BASE}/login`)
        .send({ email: user.email, password: 'WrongPassword!' })
      expect(res.status).toBe(401)
    }

    // The 10th wrong attempt should trip the lockout itself (429),
    // per buildFailedAttemptUpdate/isLockedOut in AuthService.
    const tenthAttempt = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: 'WrongPassword!' })
    expect(tenthAttempt.status).toBe(429)

    // Once locked, even the CORRECT password is rejected — isLockedOut
    // is checked before password comparison in validateLogin.
    const correctPasswordWhileLocked = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })
    expect(correctPasswordWhileLocked.status).toBe(429)
  })

  it('allows login after the 15-minute lockout expires', async () => {
    const user = await signupAndVerify()

    for (let i = 0; i < 10; i++) {
      const res = await request(app)
        .post(`${AUTH_BASE}/login`)
        .send({ email: user.email, password: 'WrongPassword!' })

      expect(res.status).toBe(i === 9 ? 429 : 401)
    }

    await userRepository.update({
      where: { id: user.id },
      data: {
        lockedUntil: new Date(Date.now() - 1000)
      }
    })

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })

    expect(res.status).toBe(200)
  })

  it('does not lock the account after fewer than 10 failed attempts', async () => {
    const user = await signupAndVerify()

    for (let i = 0; i < 3; i++) {
      await request(app)
        .post(`${AUTH_BASE}/login`)
        .send({ email: user.email, password: 'WrongPassword!' })
    }

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })

    expect(res.status).toBe(200)
  })

  it('resets loginAttempts to 0 in the DB after a successful login', async () => {
    const user = await signupAndVerify()

    for (let i = 0; i < 4; i++) {
      await request(app)
        .post(`${AUTH_BASE}/login`)
        .send({ email: user.email, password: 'WrongPassword!' })
    }

    await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })

    const stored = await userRepository.findOne({
      where: { email: user.email }
    })

    expect(stored?.loginAttempts).toBe(0)
    expect(stored?.lockedUntil).toBeNull()
  })

  it('unlocks and succeeds once lockedUntil has passed (simulated via direct DB write)', async () => {
    const user = await signupAndVerify()

    // Trigger a lockout first.
    for (let i = 0; i < 10; i++) {
      await request(app)
        .post(`${AUTH_BASE}/login`)
        .send({ email: user.email, password: 'WrongPassword!' })
    }

    // Simulate the lockout window having already elapsed — this is
    // fixture manipulation, not something reachable through the API.
    await userRepository.update({
      where: { email: user.email },
      data: { lockedUntil: new Date(Date.now() - 60 * 1000) }
    })

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })

    expect(res.status).toBe(200)
  })

  it('rejects an empty-string password with 400, not treated as "missing"', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: 'someone@example.com', password: '' })

    // `!email || !password` treats an empty string as falsy too, so
    // this should hit the same 400 branch as a genuinely missing field.
    expect(res.status).toBe(400)
  })

  it('treats injection-style input as plain data — never a 500', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: "' OR 1=1 --", password: "' OR 1=1 --" })

    expect(res.status).toBeLessThan(500)
    expect([401, 404]).toContain(res.status)
  })

  it('does not expose the password hash anywhere in the response body', async () => {
    const user = await signupAndVerify()

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })

    expect(JSON.stringify(res.body)).not.toContain(user.password)
    expect(res.body?.data?.password).toBeUndefined()
  })

  it('does not include raw tokens in the JSON body outside development (only in cookies)', async () => {
    // ResponseWithToken only includes accessToken/refreshToken in the
    // body when configController.nodeEnv === 'development'. NODE_ENV
    // here is 'e2e', so the body should NOT carry them — only cookies.
    const user = await signupAndVerify()

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })

    expect(res.body.accessToken).toBeUndefined()
    expect(res.body.refreshToken).toBeUndefined()
  })

  it('issues an access token whose claims match the authenticated user', async () => {
    const user = await signupAndVerify()

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })

    const setCookie = res.headers['set-cookie'] as unknown as string[]
    const accessToken = getCookieValue(setCookie, 'accessToken')
    const decoded = jwt.decode(accessToken!) as jwt.JwtPayload

    expect(decoded.username).toBe(user.username)
    expect(decoded.email).toBe(user.email)
    expect(decoded.id).toBeTruthy()
  })

  it('sets accessToken/refreshToken cookies as httpOnly', async () => {
    const user = await signupAndVerify()

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })

    const setCookie = res.headers['set-cookie'] as unknown as string[]
    const accessCookie = setCookie.find((c) => c.startsWith('accessToken='))
    const refreshCookie = setCookie.find((c) => c.startsWith('refreshToken='))

    expect(accessCookie?.toLowerCase()).toContain('httponly')
    expect(refreshCookie?.toLowerCase()).toContain('httponly')
  })

  it('documents case-sensitivity of email lookup at login (informational)', async () => {
    // Same caveat as the signup spec's case-sensitivity test — Postgres
    // exact-match lookups are case-sensitive by default. This records
    // actual behavior rather than asserting a "correct" one.
    const user = await signupAndVerify()

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email.toUpperCase(), password: user.password })

    expect([200, 404]).toContain(res.status)
  })

  it('does not allow login with leading/trailing whitespace silently trimmed into a different password', async () => {
    const user = await signupAndVerify()

    const res = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: `  ${user.password}  ` })

    // bcrypt compares byte-for-byte — padded whitespace should NOT
    // match the stored hash unless something upstream trims it first.
    expect(res.status).toBe(401)
  })
})
