import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue } from '../setup/waitForMailJob'
import { AUTH_BASE, signupAndVerify, randomUser } from '../helpers/auth.helpers'
import { userRepository } from '../../features/user/user.module'

describe('POST /login', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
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
})
