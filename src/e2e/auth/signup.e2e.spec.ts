import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue, waitForMailJob } from '../setup/waitForMailJob'
import { AUTH_BASE, validSignupBody } from '../helpers/auth.helpers'
import { userRepository } from '../../features/user/user.module'

describe('POST /signup', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('creates a new user and queues a verification email', async () => {
    const body = validSignupBody()

    const res = await request(app).post(`${AUTH_BASE}/signup`).send(body)

    expect(res.status).toBe(202)
    expect(typeof res.body.message).toBe('string')
    expect(typeof res.body.data).toBe('object')
    expect(res.body.data).toHaveProperty('email')
    expect(res.body.data.email).toContain(body.email)

    const mailJob = await waitForMailJob((data) => data.email === body.email)
    expect(mailJob.template).toBe('confirmSignup')
    expect(mailJob.token).toBeTruthy()
    expect(mailJob.username).toBe(body.username)
  })

  it('rejects a duplicate email with 400', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)

    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...body, username: `different_${Date.now()}` })

    expect(res.status).toBe(400)
  })

  it('rejects a duplicate username with 400', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)

    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...body, email: `different_${Date.now()}@example.com` })

    expect(res.status).toBe(400)
  })

  it('rejects an invalid email with 400', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...validSignupBody(), email: 'not-an-email' })

    expect(res.status).toBe(400)
  })

  it('rejects a password shorter than 8 characters with 400', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...validSignupBody(), password: '123' })

    expect(res.status).toBe(400)
  })

  it('rejects a username shorter than 2 characters with 400', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...validSignupBody(), username: 'a' })

    expect(res.status).toBe(400)
  })

  it('rejects an empty request body with 400', async () => {
    const res = await request(app).post(`${AUTH_BASE}/signup`).send({})

    expect(res.status).toBe(400)
  })
})

describe('PATCH /confirm-signup/:token', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('verifies the account with a valid token', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)

    const mailJob = await waitForMailJob((data) => data.email === body.email)

    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-signup/${mailJob.token}`
    )

    expect(res.status).toBe(200)
  })

  it('rejects an invalid/malformed token with 400', async () => {
    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-signup/not-a-real-token`
    )

    expect(res.status).toBe(400)
  })

  it('rejects reusing an already-consumed token with 400', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    const mailJob = await waitForMailJob((data) => data.email === body.email)

    const firstAttempt = await request(app).patch(
      `${AUTH_BASE}/confirm-signup/${mailJob.token}`
    )

    const secondAttempt = await request(app).patch(
      `${AUTH_BASE}/confirm-signup/${mailJob.token}`
    )

    expect(firstAttempt.status).toBe(200)
    expect(secondAttempt.status).toBe(409)
  })
})

describe('POST /resend-verification', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('resends a verification email for an unverified account', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    await waitForMailJob((data) => data.email === body.email) // drain the signup job first
    await clearMailQueue()

    // Move updatedAt outside the 2-minute cooldown.
    await userRepository.update({
      where: { email: body.email },
      data: {
        updatedAt: new Date(Date.now() - 2 * 60 * 1000 - 1000)
      }
    })

    const res = await request(app)
      .post(`${AUTH_BASE}/resend-verification`)
      .send({ email: body.email })

    expect(res.status).toBe(202)

    const mailJob = await waitForMailJob((data) => data.email === body.email)
    expect(mailJob.template).toBe('confirmSignup')
  })

  it('returns 404 for a non-existent account', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/resend-verification`)
      .send({ email: 'nobody@example.com' })

    expect(res.status).toBe(404)
  })

  it('returns 409 if the account is already verified', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    const mailJob = await waitForMailJob((data) => data.email === body.email)
    await request(app).patch(`${AUTH_BASE}/confirm-signup/${mailJob.token}`)

    const res = await request(app)
      .post(`${AUTH_BASE}/resend-verification`)
      .send({ email: body.email })

    expect(res.status).toBe(409)
  })

  it('enforces the 2-minute resend cooldown immediately after signup', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    await waitForMailJob((data) => data.email === body.email)

    // signup's own token-generation step updates the user row, so
    // `updatedAt` is fresh — an immediate resend should still be inside
    // the 2-minute cooldown window.
    const res = await request(app)
      .post(`${AUTH_BASE}/resend-verification`)
      .send({ email: body.email })

    expect(res.status).toBe(429)
  })
})
