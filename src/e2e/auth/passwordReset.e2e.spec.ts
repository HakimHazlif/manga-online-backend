import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue, waitForMailJob } from '../setup/waitForMailJob'
import { ormModule } from '../../config/ormModule'
import {
  AUTH_BASE,
  signupAndVerify,
  signupVerifyAndLogin,
  getCookieValue
} from '../helpers/auth.helpers'

describe('POST /password-forget', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('returns 202 and queues a reset email for an existing verified account', async () => {
    const user = await signupAndVerify()

    const res = await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })

    expect(res.status).toBe(202)

    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )
    expect(mailJob.template).toBe('passwordReset')
    expect(mailJob.token).toBeTruthy()
  })

  it('returns the SAME 202 response for a non-existent account (no enumeration)', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: 'nobody@example.com' })

    expect(res.status).toBe(202)
  })

  it('returns the same 202 response for an unverified account (no enumeration)', async () => {
    // Signed up but never confirmed.
    const unverified = {
      email: `unverified_${Date.now()}@example.com`,
      username: `unverified_${Date.now()}`,
      password: 'Password123!'
    }
    await request(app).post(`${AUTH_BASE}/signup`).send(unverified)

    const res = await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: unverified.email })

    expect(res.status).toBe(202)
  })
})

describe('PATCH /password-reset/:token', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('resets the password with a valid token, and old refresh sessions stop working', async () => {
    const { user, setCookie } = await signupVerifyAndLogin()
    const oldRefreshToken = getCookieValue(setCookie, 'refreshToken')

    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )

    const newPassword = 'BrandNewPassword456!'
    const resetRes = await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJob.token}`)
      .send({ password: newPassword })

    expect(resetRes.status).toBe(200)

    // Old password should no longer work.
    const oldPasswordLogin = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })
    expect(oldPasswordLogin.status).toBe(401)

    // New password should work.
    const newPasswordLogin = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: newPassword })
    expect(newPasswordLogin.status).toBe(200)

    // Session invalidation: the refresh token issued BEFORE the reset
    // should no longer work (updatePassword sets refreshToken: null).
    const staleRefresh = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${oldRefreshToken}`)
    expect(staleRefresh.status).not.toBe(200)
  })

  it('rejects an invalid/garbage token with 400', async () => {
    const res = await request(app)
      .patch(`${AUTH_BASE}/password-reset/not-a-real-token`)
      .send({ password: 'SomeNewPassword123!' })

    expect(res.status).toBe(400)
  })

  it('rejects reusing an already-consumed token with 400', async () => {
    const user = await signupAndVerify()
    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const mailJob = await waitForMailJob((data) => data.email === user.email)

    await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJob.token}`)
      .send({ password: 'FirstNewPassword123!' })

    const secondAttempt = await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJob.token}`)
      .send({ password: 'SecondNewPassword123!' })

    expect(secondAttempt.status).toBe(400)
  })

  it('rejects an expired token with 400', async () => {
    const user = await signupAndVerify()
    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const mailJob = await waitForMailJob((data) => data.email === user.email)

    // Directly manipulate the DB to simulate expiry — this is fixture
    // setup, not something the API under test should be able to do to
    // itself, so bypassing the API for this one write is intentional.
    const client = ormModule.getDataSource()
    await client.user.updateMany({
      where: { email: user.email },
      data: { passwordResetExpires: new Date(Date.now() - 60 * 60 * 1000) }
    })

    const res = await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJob.token}`)
      .send({ password: 'SomeNewPassword123!' })

    expect(res.status).toBe(400)
  })

  it('rejects a password shorter than 8 characters with 400', async () => {
    const user = await signupAndVerify()
    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const mailJob = await waitForMailJob((data) => data.email === user.email)

    const res = await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJob.token}`)
      .send({ password: '123' })

    expect(res.status).toBe(400)
  })
})
