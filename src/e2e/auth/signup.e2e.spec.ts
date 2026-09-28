import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue, waitForMailJob } from '../setup/waitForMailJob'
import { AUTH_BASE, validSignupBody } from '../helpers/auth.helpers'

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
