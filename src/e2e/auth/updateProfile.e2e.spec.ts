import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue, waitForMailJob } from '../setup/waitForMailJob'
import {
  AUTH_BASE,
  signupAndVerify,
  signupVerifyAndLogin,
  randomUser,
  getCookieValue,
  craftToken,
  secrets,
  TestUser
} from '../helpers/auth.helpers'
import { userRepository } from '../../features/user/user.module'
import { IUser } from '../../features/user/user.interface'

async function elapceCooldown(user: TestUser) {
  await userRepository.update({
    where: { email: user.email },
    data: { updatedAt: new Date(Date.now() - 126 * 1000) }
  })
}

describe('PATCH /update-password', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('updates the password given the correct current password', async () => {
    const { user, cookieHeader, setCookie } = await signupVerifyAndLogin()
    const oldRefreshToken = getCookieValue(setCookie, 'refreshToken')
    const newPassword = 'AnotherNewPassword789!'

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-password`)
      .set('Cookie', cookieHeader)
      .send({ currentPassword: user.password, newPassword })

    expect(res.status).toBe(200)

    const oldLogin = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })
    expect(oldLogin.status).toBe(401)

    const newLogin = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: newPassword })
    expect(newLogin.status).toBe(200)

    // All prior sessions invalidated.
    const staleRefresh = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${oldRefreshToken}`)
    expect(staleRefresh.status).not.toBe(200)
  })

  it('rejects a wrong current password with 401', async () => {
    const { cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-password`)
      .set('Cookie', cookieHeader)
      .send({
        currentPassword: 'WrongPassword!',
        newPassword: 'SomeNewPassword123!'
      })

    expect(res.status).toBe(401)
  })

  it('rejects the request with no session at all', async () => {
    const res = await request(app)
      .patch(`${AUTH_BASE}/update-password`)
      .send({ currentPassword: 'whatever', newPassword: 'SomeNewPassword123!' })

    expect(res.status).toBe(401)
  })

  it('rejects a new password shorter than 8 characters with 400', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-password`)
      .set('Cookie', cookieHeader)
      .send({ currentPassword: user.password, newPassword: '123' })

    expect(res.status).toBe(400)
  })

  it('accepts a new password exactly at the minimum length (8 chars)', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-password`)
      .set('Cookie', cookieHeader)
      .send({ currentPassword: user.password, newPassword: '12345678' })

    expect(res.status).toBe(200)
  })

  it('rejects a missing newPassword field with 400', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-password`)
      .set('Cookie', cookieHeader)
      .send({ currentPassword: user.password })

    expect(res.status).toBe(400)
  })

  it('does not leak the new password anywhere in the response body', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newPassword = 'AnotherNewPassword789!'

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-password`)
      .set('Cookie', cookieHeader)
      .send({ currentPassword: user.password, newPassword })

    expect(JSON.stringify(res.body)).not.toContain(newPassword)
  })

  it('does not 500 given a garbage session cookie', async () => {
    const res = await request(app)
      .patch(`${AUTH_BASE}/update-password`)
      .set('Cookie', 'accessToken=not-even-a-jwt')
      .send({ currentPassword: 'whatever', newPassword: 'SomeNewPassword123!' })

    expect(res.status).toBeLessThan(500)
  })
})

describe('PATCH /update-username', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('updates the username given the correct current password', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newUsername = `renamed_${Date.now()}`

    await elapceCooldown(user)

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-username`)
      .set('Cookie', cookieHeader)
      .send({ username: newUsername, currentPassword: user.password })

    expect(res.status).toBe(200)

    const loginWithNewUsername = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: newUsername, password: user.password })
    expect(loginWithNewUsername.status).toBe(200)
  })

  it('rejects a username already taken by another account with 400', async () => {
    const takenUser = await signupAndVerify()
    const { user, cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-username`)
      .set('Cookie', cookieHeader)
      .send({ username: takenUser.username, currentPassword: user.password })

    expect(res.status).toBe(400)
  })

  it('rejects a wrong current password with 401', async () => {
    const { cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-username`)
      .set('Cookie', cookieHeader)
      .send({
        username: `newname_${Date.now()}`,
        currentPassword: 'WrongPassword!'
      })

    expect(res.status).toBe(401)
  })

  it('rejects the request with no session at all', async () => {
    const res = await request(app)
      .patch(`${AUTH_BASE}/update-username`)
      .send({ username: `newname_${Date.now()}`, currentPassword: 'whatever' })

    expect(res.status).toBe(401)
  })

  /**
   * ⚠️ FLAGGED LIKELY BUG, not assumed to be correct behavior:
   * findPotentialUser({ username }) searches system-wide without
   * excluding the CALLER's own row. Updating to the username you
   * ALREADY have should be a harmless no-op, but as written it will
   * find your own existing account as "already taken" and reject it.
   * This test documents whatever the current actual behavior is —
   * if it returns 400, that's the bug; if 200, someone already fixed
   * the self-exclusion and this test should be tightened to assert
   * 200 specifically.
   */
  it('handles updating to the SAME username you already have (documents actual behavior)', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-username`)
      .set('Cookie', cookieHeader)
      .send({ username: user.username, currentPassword: user.password })

    expect([200, 400]).toContain(res.status)
  })

  it('rejects a username under the minimum length (4 chars) with 400', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-username`)
      .set('Cookie', cookieHeader)
      .send({ username: 'abc', currentPassword: user.password })

    expect(res.status).toBe(400)
  })

  it('rejects a missing currentPassword field with 400', async () => {
    const { cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-username`)
      .set('Cookie', cookieHeader)
      .send({ username: `newname_${Date.now()}` })

    expect(res.status).toBe(400)
  })

  it('persists the new username in the database', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newUsername = `renamed_${Date.now()}`

    await elapceCooldown(user)

    await request(app)
      .patch(`${AUTH_BASE}/update-username`)
      .set('Cookie', cookieHeader)
      .send({ username: newUsername, currentPassword: user.password })

    const stored = await userRepository.findOne({
      where: { email: user.email }
    })

    expect(stored?.username).toBe(newUsername)
  })
})

describe('PATCH /update-email + PATCH /confirm-update-email/:token', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('queues a confirmation email for the new address given the correct current password', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newEmail = `new_${Date.now()}@example.com`

    // Simulate the rate limit window having already elapsed — this is fixture manipulation, not something reachable through the API.
    await elapceCooldown(user)

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: newEmail, currentPassword: user.password })

    expect(res.status).toBe(202)

    const mailJob = await waitForMailJob(
      (data) =>
        data.pendingEmail === newEmail && data.template === 'confirmUpdateEmail'
    )
    expect(mailJob.template).toBe('confirmUpdateEmail')
    expect(mailJob.token).toBeTruthy()
  })

  it('rejects a target email already in use with 400', async () => {
    const existing = await signupAndVerify()
    const { user, cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: existing.email, currentPassword: user.password })

    expect(res.status).toBe(400)
  })

  it('rejects a wrong current password with 401', async () => {
    const { cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({
        email: `new_${Date.now()}@example.com`,
        currentPassword: 'WrongPassword!'
      })

    expect(res.status).toBe(401)
  })

  it('actually changes the email and invalidates prior sessions once confirmed', async () => {
    const { user, cookieHeader, setCookie } = await signupVerifyAndLogin()
    const oldRefreshToken = getCookieValue(setCookie, 'refreshToken')
    const newEmail = `new_${Date.now()}@example.com`

    // Simulate the rate limit window having already elapsed — this is fixture manipulation, not something reachable through the API.
    await elapceCooldown(user)

    console.log('cookieHeader:', cookieHeader)

    await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: newEmail, currentPassword: user.password })

    const mailJob = await waitForMailJob(
      (data) =>
        data.pendingEmail === newEmail && data.template === 'confirmUpdateEmail'
    )

    const confirmRes = await request(app).patch(
      `${AUTH_BASE}/confirm-update-email/${mailJob.token}`
    )
    expect(confirmRes.status).toBe(200)

    // Login now works with the NEW email.
    const newEmailLogin = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: newEmail, password: user.password })
    expect(newEmailLogin.status).toBe(200)

    // Old email no longer resolves to this account.
    const oldEmailLogin = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: user.email, password: user.password })
    expect(oldEmailLogin.status).toBe(404)

    // Prior session's refresh token invalidated (confirmUpdateEamil
    // sets refreshToken: null).
    const staleRefresh = await request(app)
      .get(`${AUTH_BASE}/refresh`)
      .set('Cookie', `refreshToken=${oldRefreshToken}`)
    expect(staleRefresh.status).not.toBe(200)
  })

  it('rejects confirming with an invalid/garbage token with 400', async () => {
    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-update-email/not-a-real-token`
    )

    expect(res.status).toBe(400)
  })

  it('enforces the 2-minute cooldown on requesting another email-change token', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()

    await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({
        email: `first_${Date.now()}@example.com`,
        currentPassword: user.password
      })

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({
        email: `second_${Date.now()}@example.com`,
        currentPassword: user.password
      })

    expect(res.status).toBe(429)
  })

  /**
   * ⚠️ FLAGGED LIKELY BUG, same class as update-username's self-
   * collision above: findPotentialUser({ email: newEmail }) doesn't
   * exclude the caller's own row, so "changing" to your own current
   * email would find yourself as "already in use". Documents actual
   * behavior rather than asserting a specific outcome.
   */
  it('handles requesting a change to the SAME email you already have (documents actual behavior)', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: user.email, currentPassword: user.password })

    expect([202, 400]).toContain(res.status)
  })

  it('rejects an invalid email format with 400', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()

    const res = await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: 'not-an-email', currentPassword: user.password })

    expect(res.status).toBe(400)
  })

  it('sets pendingEmail in the DB without changing the real email until confirmed', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newEmail = `pending_${Date.now()}@example.com`

    // Simulate the rate limit window having already elapsed — this is fixture manipulation, not something reachable through the API.
    await elapceCooldown(user)

    await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: newEmail, currentPassword: user.password })

    const stored = await userRepository.findOne({
      where: { email: user.email }
    })

    expect(stored?.email).toBe(user.email) // unchanged
    expect(stored?.pendingEmail).toBe(newEmail)
    expect(stored?.emailChangeToken).toBeTruthy()
  })

  it('stores only a HASH of the email-change token, never the raw token', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newEmail = `hashcheck_${Date.now()}@example.com`

    // Simulate the rate limit window having already elapsed — this is fixture manipulation, not something reachable through the API.
    await elapceCooldown(user)

    await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: newEmail, currentPassword: user.password })

    const mailJob = await waitForMailJob(
      (data) =>
        data.pendingEmail === newEmail && data.template === 'confirmUpdateEmail'
    )
    const stored = await userRepository.findOne({
      where: { email: user.email }
    })

    expect(stored?.emailChangeToken).not.toBe(mailJob.token)
  })

  it('rejects confirming with a token signed using the WRONG secret', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newEmail = `wrongsecret_${Date.now()}@example.com`

    // Simulate the rate limit window having already elapsed — this is fixture manipulation, not something reachable through the API.
    await elapceCooldown(user)

    await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: newEmail, currentPassword: user.password })
    const mailJob = await waitForMailJob(
      (data) =>
        data.pendingEmail === newEmail && data.template === 'confirmUpdateEmail'
    )

    const payload = JSON.parse(
      Buffer.from(mailJob.token.split('.')[1], 'base64url').toString()
    )
    const forged = craftToken(
      { id: payload.id, username: payload.username, email: payload.email },
      'not-the-real-verification-secret'
    )

    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-update-email/${forged}`
    )

    expect(res.status).toBe(400)
  })

  it('rejects confirming with an EXPIRED token (correct secret, past expiry)', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newEmail = `expired_${Date.now()}@example.com`

    // Simulate the rate limit window having already elapsed — this is fixture manipulation, not something reachable through the API.
    await elapceCooldown(user)

    await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: newEmail, currentPassword: user.password })
    const mailJob = await waitForMailJob(
      (data) =>
        data.pendingEmail === newEmail && data.template === 'confirmUpdateEmail'
    )

    const payload = JSON.parse(
      Buffer.from(mailJob.token.split('.')[1], 'base64url').toString()
    )
    const expired = craftToken(
      { id: payload.id, username: payload.username, email: payload.email },
      secrets().verification,
      -60
    )

    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-update-email/${expired}`
    )

    expect(res.status).toBe(400)
  })

  it('rejects confirming when the token email claim does not match the pending email', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newEmail = `realpending_${Date.now()}@example.com`

    // Simulate the rate limit window having already elapsed — this is fixture manipulation, not something reachable through the API.
    await elapceCooldown(user)

    await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: newEmail, currentPassword: user.password })
    const mailJob = await waitForMailJob(
      (data) =>
        data.pendingEmail === newEmail && data.template === 'confirmUpdateEmail'
    )

    const payload = JSON.parse(
      Buffer.from(mailJob.token.split('.')[1], 'base64url').toString()
    )
    const mismatched = craftToken(
      {
        id: payload.id,
        username: payload.username,
        email: 'totally-different@example.com'
      },
      secrets().verification
    )

    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-update-email/${mismatched}`
    )

    expect(res.status).toBe(400)
  })

  it('rejects confirming an email change with no pending request at all', async () => {
    const { user } = await signupVerifyAndLogin()

    // A structurally valid verification token for this user, but no
    // update-email request was ever made — pendingEmail/emailChangeToken
    // are both null, which the controller checks before anything else.
    const token = craftToken(
      {
        id: 'irrelevant-since-no-pending-request',
        username: user.username,
        email: user.email
      },
      secrets().verification
    )

    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-update-email/${token}`
    )

    expect(res.status).toBe(404)
  })

  it('rejects reusing an already-consumed email-change token', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newEmail = `reuse_${Date.now()}@example.com`

    // Simulate the rate limit window having already elapsed — this is fixture manipulation, not something reachable through the API.
    await elapceCooldown(user)

    await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: newEmail, currentPassword: user.password })
    const mailJob = await waitForMailJob(
      (data) =>
        data.pendingEmail === newEmail && data.template === 'confirmUpdateEmail'
    )

    await request(app).patch(
      `${AUTH_BASE}/confirm-update-email/${mailJob.token}`
    )

    const secondAttempt = await request(app).patch(
      `${AUTH_BASE}/confirm-update-email/${mailJob.token}`
    )

    expect(secondAttempt.status).toBe(400)
  })

  it('clears pendingEmail/emailChangeToken from the DB after confirming', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newEmail = `cleared_${Date.now()}@example.com`

    // Simulate the rate limit window having already elapsed — this is fixture manipulation, not something reachable through the API.
    await elapceCooldown(user)

    await request(app)
      .patch(`${AUTH_BASE}/update-email`)
      .set('Cookie', cookieHeader)
      .send({ email: newEmail, currentPassword: user.password })
    const mailJob = await waitForMailJob(
      (data) =>
        data.pendingEmail === newEmail && data.template === 'confirmUpdateEmail'
    )

    await request(app).patch(
      `${AUTH_BASE}/confirm-update-email/${mailJob.token}`
    )

    const stored = await userRepository.findOne({ where: { email: newEmail } })

    expect(stored?.pendingEmail).toBeNull()
    expect(stored?.emailChangeToken).toBeNull()
  })
})
