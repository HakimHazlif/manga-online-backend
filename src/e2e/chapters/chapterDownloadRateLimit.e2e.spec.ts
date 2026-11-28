import { randomUUID } from 'crypto'
import request from 'supertest'
import type { Express } from 'express'

/**
 * The limit is read when the limiter module is imported, so this file sets it
 * and only then loads the app. Do not statically import the app here, nor a
 * helper that imports it.
 */
const BASE = '/api/v4/chapters'
const LIMIT = 3
const previous = process.env.DOWNLOAD_RATE_LIMIT
let app: Express

beforeAll(() => {
  process.env.DOWNLOAD_RATE_LIMIT = String(LIMIT)
  app = require('../../app').app
})

afterAll(() => {
  if (previous === undefined) delete process.env.DOWNLOAD_RATE_LIMIT
  else process.env.DOWNLOAD_RATE_LIMIT = previous
})

const download = (ip: string, id: string = randomUUID()) =>
  request(app).get(`${BASE}/${id}/download`).set('X-Forwarded-For', ip)

describe('GET /chapters/:id/download rate limit', () => {
  it(`answers 429 after ${LIMIT} requests of one IP, whatever their outcome`, async () => {
    const ip = '10.200.0.1'

    expect((await download(ip, 'not-a-uuid')).status).toBe(400)
    for (let i = 1; i < LIMIT; i++)
      expect((await download(ip)).status).toBe(404)

    const res = await download(ip)

    expect(res.status).toBe(429)
    expect(res.body.message).toBeDefined()
    expect(res.headers['ratelimit-policy']).toContain(`${LIMIT};w=60`)
  })

  it('counts each IP on its own', async () => {
    for (let i = 0; i <= LIMIT; i++) await download('10.200.0.2')

    expect((await download('10.200.0.3')).status).toBe(404)
  })
})
