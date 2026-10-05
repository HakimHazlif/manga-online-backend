import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue, waitForMailJob } from '../setup/waitForMailJob'
import {
  AUTH_BASE,
  signupAndVerify,
  signupVerifyAndLogin,
  getCookieValue
} from '../helpers/auth.helpers'
import { userRepository } from '../../features/user/user.module'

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

  it('rejects an empty body with 400', async () => {
    const res = await request(app).post(`${AUTH_BASE}/password-forget`).send({})

    expect(res.status).toBe(400)
  })

  it('invalidates an earlier reset token when a second forgot-password request is made', async () => {
    const user = await signupAndVerify()

    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const firstJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )

    await clearMailQueue()
    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const secondJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )

    expect(secondJob.token).not.toBe(firstJob.token)

    // The FIRST token should no longer work — the DB row now stores
    // the second request's hash, overwriting the first.
    const staleAttempt = await request(app)
      .patch(`${AUTH_BASE}/password-reset/${firstJob.token}`)
      .send({ password: 'SomeNewPassword123!' })

    expect(staleAttempt.status).toBe(400)

    // The SECOND (current) token should work.
    const currentAttempt = await request(app)
      .patch(`${AUTH_BASE}/password-reset/${secondJob.token}`)
      .send({ password: 'SomeNewPassword123!' })

    expect(currentAttempt.status).toBe(200)
  })

  it('stores only a HASH of the reset token, never the raw token', async () => {
    const user = await signupAndVerify()
    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )

    const stored = await userRepository.findOne({
      where: { email: user.email }
    })

    expect(stored?.passwordResetToken).toBeTruthy()
    expect(stored?.passwordResetToken).not.toBe(mailJob.token)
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
    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )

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
    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )

    // Directly manipulate the DB to simulate expiry — this is fixture
    // setup, not something the API under test should be able to do to
    // itself, so bypassing the API for this one write is intentional.
    await userRepository.update({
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
    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )

    const res = await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJob.token}`)
      .send({ password: '123' })

    expect(res.status).toBe(400)
  })

  it('accepts a password exactly at the minimum length (8 chars)', async () => {
    const user = await signupAndVerify()
    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )

    const res = await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJob.token}`)
      .send({ password: '12345678' })

    expect(res.status).toBe(200)
  })

  it('rejects an empty request body with 400', async () => {
    const user = await signupAndVerify()
    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )

    const res = await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJob.token}`)
      .send({})

    expect(res.status).toBe(400)
  })

  it("rejects one user's token used to reset a DIFFERENT user's password", async () => {
    const userA = await signupAndVerify()
    const userB = await signupAndVerify()

    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: userA.email })
    const mailJobA = await waitForMailJob(
      (data) => data.email === userA.email && data.template === 'passwordReset'
    )

    // Attempting the reset is fine in isolation (the token only maps to
    // userA regardless of who submits it) — this confirms userB's
    // credentials are genuinely untouched by it.
    await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJobA.token}`)
      .send({ password: 'HijackAttempt123!' })

    const userBStillWorks = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: userB.email, password: userB.password })

    expect(userBStillWorks.status).toBe(200)
  })

  it('does not leak the new password anywhere in the response body', async () => {
    const user = await signupAndVerify()
    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )
    const newPassword = 'BrandNewPassword456!'

    const res = await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJob.token}`)
      .send({ password: newPassword })

    expect(JSON.stringify(res.body)).not.toContain(newPassword)
  })

  it('clears passwordResetToken/Expires from the DB after a successful reset', async () => {
    const user = await signupAndVerify()
    await request(app)
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })
    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )

    await request(app)
      .patch(`${AUTH_BASE}/password-reset/${mailJob.token}`)
      .send({ password: 'BrandNewPassword456!' })

    const stored = await userRepository.findOne({
      where: { email: user.email }
    })

    expect(stored?.passwordResetToken).toBeNull()
    expect(stored?.passwordResetExpires).toBeNull()
  })
})
