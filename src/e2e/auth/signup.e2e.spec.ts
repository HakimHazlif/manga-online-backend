import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue, waitForMailJob } from '../setup/waitForMailJob'
import {
  AUTH_BASE,
  craftToken,
  secrets,
  validSignupBody
} from '../helpers/auth.helpers'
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

  it('the default role of a new user is User', async () => {
    const body = validSignupBody()

    const res = await request(app).post(`${AUTH_BASE}/signup`).send(body)

    expect(res.status).toBe(202)

    const user = await userRepository.findOne({
      where: { username: body.username },
      select: { role: { name: true } }
    })

    expect(user).not.toBeFalsy()
    expect(user).toHaveProperty('role')
    expect(user?.role).toHaveProperty('name')
    expect(user?.role.name).toBe('User')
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

  it('rejects missing individual required fields with 400', async () => {
    const base = validSignupBody()

    for (const field of ['username', 'email', 'password'] as const) {
      const { [field]: _omitted, ...withoutField } = base
      const res = await request(app)
        .post(`${AUTH_BASE}/signup`)
        .send(withoutField)

      expect(res.status).toBe(400)
    }
  })

  it('rejects a whitespace-only username with 400', async () => {
    // Length(2, 150) alone would pass "   " (3 chars) — this documents
    // whether the app actually trims/rejects blank-looking usernames.
    // If this test FAILS (returns 202), that's a real validation gap
    // worth fixing, not a test bug.
    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...validSignupBody(), username: '   ' })

    expect(res.status).toBe(400)
  })

  it('accepts a username exactly at the minimum length (2 chars)', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...validSignupBody(), username: 'ab' })

    expect(res.status).toBe(202)
  })

  it('rejects a username over the maximum length (151 chars) with 400', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...validSignupBody(), username: 'a'.repeat(151) })

    expect(res.status).toBe(400)
  })

  it('accepts a password exactly at the minimum length (8 chars)', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...validSignupBody(), password: '12345678' })

    expect(res.status).toBe(202)
  })

  it('rejects non-string field types with 400 (not a 500)', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({
        username: 12345,
        email: { nested: 'object' },
        password: ['array']
      })

    expect(res.status).toBe(400)
  })

  it('does not let a client set privileged fields via the request body (mass assignment)', async () => {
    // Attempts to smuggle fields the DTO doesn't declare. If
    // validateDto strips unknown properties (as @Expose-based
    // class-transformer usage typically does), the account should
    // still come out UNVERIFIED and unable to log in — which is what
    // this checks, rather than assuming stripping works.
    const body = {
      ...validSignupBody(),
      isVerified: true,
      status: 'active',
      roleId: 'attacker-chosen-role-id',
      authProvider: 'google',
      verificationToken: null
    }

    const signupRes = await request(app).post(`${AUTH_BASE}/signup`).send(body)
    expect([202, 400]).toContain(signupRes.status)

    if (signupRes.status === 202) {
      // If signup went through, the smuggled isVerified must NOT have
      // taken effect — login should still be blocked as unverified.
      const loginRes = await request(app)
        .post(`${AUTH_BASE}/login`)
        .send({ email: body.email, password: body.password })

      expect(loginRes.status).not.toBe(200)
    }
  })

  it('treats injection-style strings as plain data — never a 500', async () => {
    const res = await request(app).post(`${AUTH_BASE}/signup`).send({
      username: "Robert'); DROP TABLE users;--",
      email: 'a@b.com',
      password: 'Password123!'
    })

    // Either accepted as an ordinary (if odd) username, or rejected by
    // validation — both fine. What must NOT happen is an unhandled 500.
    expect(res.status).toBeLessThan(500)
  })

  it('handles case-differing duplicate emails consistently (documents actual behavior)', async () => {
    // Postgres unique indexes are case-SENSITIVE on plain VARCHAR by
    // default, so "Foo@x.com" and "foo@x.com" are technically distinct
    // rows unless the app normalizes. This test records what actually
    // happens rather than asserting what "should" — if the second
    // signup returns 202, two accounts can share the same real-world
    // mailbox, which is worth deciding on deliberately.
    const base = validSignupBody()
    const lower = base.email.toLowerCase()
    const upper = base.email.toUpperCase()

    await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...base, email: lower })

    const second = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send({ ...base, username: `${base.username}_2`, email: upper })

    // Recorded, not judged: 400 means the app normalizes/dedupes case;
    // 202 means it does not.
    expect([202, 400]).toContain(second.status)
  })

  it('lets exactly one of two concurrent signups with the same email succeed', async () => {
    // Exercises the race the pre-check alone can't close — both
    // requests can pass checkTakenAccount before either commits, so
    // this depends on the DB unique constraint + the
    // UniqueConstraintViolationError translation actually working.
    const base = validSignupBody()

    const [a, b] = await Promise.all([
      request(app)
        .post(`${AUTH_BASE}/signup`)
        .send({ ...base, username: `${base.username}_a` }),
      request(app)
        .post(`${AUTH_BASE}/signup`)
        .send({ ...base, username: `${base.username}_b` })
    ])

    const statuses = [a.status, b.status].sort()
    expect(statuses).toEqual([202, 400])
  })

  it('lets exactly one of two concurrent signups with the same username succeed', async () => {
    const base = validSignupBody()

    const [a, b] = await Promise.all([
      request(app)
        .post(`${AUTH_BASE}/signup`)
        .send({ ...base, email: `a_${base.email}` }),
      request(app)
        .post(`${AUTH_BASE}/signup`)
        .send({ ...base, email: `b_${base.email}` })
    ])

    const statuses = [a.status, b.status].sort()
    expect(statuses).toEqual([202, 400])
  })

  it('does not expose the password or any token in the signup response body', async () => {
    const body = validSignupBody()

    const res = await request(app).post(`${AUTH_BASE}/signup`).send(body)

    const serialized = JSON.stringify(res.body)
    expect(serialized).not.toContain(body.password)
    expect(res.headers['set-cookie']).toBeUndefined()
  })

  it('does not log the user in on signup (no session cookies until verified + login)', async () => {
    const res = await request(app)
      .post(`${AUTH_BASE}/signup`)
      .send(validSignupBody())

    const cookies = (res.headers['set-cookie'] ?? []) as unknown as string[]
    expect(cookies.some((c) => c.startsWith('accessToken='))).toBe(false)
    expect(cookies.some((c) => c.startsWith('refreshToken='))).toBe(false)
  })

  it('stores the password hashed, never in plaintext', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)

    const stored = await userRepository.findOne({
      where: { email: body.email }
    })

    expect(stored?.password).toBeTruthy()
    expect(stored?.password).not.toBe(body.password)
    expect(stored?.password).toMatch(/^\$2[aby]\$/) // bcrypt hash prefix
  })

  it('stores only a HASH of the verification token, never the raw token', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    const mailJob = await waitForMailJob((data) => data.email === body.email)

    const stored = await userRepository.findOne({
      where: { email: body.email }
    })

    expect(stored?.verificationToken).toBeTruthy()
    expect(stored?.verificationToken).not.toBe(mailJob.token)
  })

  it('creates the account as unverified, active, and with the USER role', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)

    const stored = await userRepository.findOne({
      where: { email: body.email },
      include: { role: true }
    })

    expect(stored?.isVerified).toBe(false)
    expect(stored?.status).toBe('active')
    expect(stored?.role?.name).toBe('User')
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

  it('rejects a token signed with the WRONG secret with 400', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    const mailJob = await waitForMailJob((data) => data.email === body.email)

    // Decode the real token's payload, then re-sign it with a wrong
    // secret — structurally valid JWT, cryptographically invalid.
    const realPayload = JSON.parse(
      Buffer.from(mailJob.token.split('.')[1], 'base64url').toString()
    )
    const forged = craftToken(
      {
        id: realPayload.id,
        username: realPayload.username,
        email: realPayload.email
      },
      'definitely-not-the-real-secret'
    )

    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-signup/${forged}`
    )

    expect(res.status).toBe(400)
  })

  it('rejects an EXPIRED token (correct secret, already past expiry) with 400', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    const mailJob = await waitForMailJob((data) => data.email === body.email)

    const realPayload = JSON.parse(
      Buffer.from(mailJob.token.split('.')[1], 'base64url').toString()
    )
    const expired = craftToken(
      {
        id: realPayload.id,
        username: realPayload.username,
        email: realPayload.email
      },
      secrets().verification,
      -60 // already expired 60 seconds ago
    )

    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-signup/${expired}`
    )

    expect(res.status).toBe(400)
  })

  it('rejects a validly-signed token whose payload email does not match the account', async () => {
    // Exercises the `decoded.email !== expectedEmail` branch
    // specifically: correct secret, real user id, wrong email claim.
    // The hash comparison would ALSO fail here since this token differs
    // from the one whose hash is stored — so this confirms the token
    // is rejected either way, rather than isolating which of the two
    // checks fired first.
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    const mailJob = await waitForMailJob((data) => data.email === body.email)

    const realPayload = JSON.parse(
      Buffer.from(mailJob.token.split('.')[1], 'base64url').toString()
    )
    const mismatched = craftToken(
      {
        id: realPayload.id,
        username: realPayload.username,
        email: 'someone-else@example.com'
      },
      secrets().verification
    )

    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-signup/${mismatched}`
    )

    expect(res.status).toBe(400)
  })

  it('returns 404 for a validly-signed token referencing a user that does not exist', async () => {
    const orphan = craftToken(
      {
        id: '00000000-0000-0000-0000-000000000000',
        username: 'ghost',
        email: 'ghost@example.com'
      },
      secrets().verification
    )

    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-signup/${orphan}`
    )

    expect(res.status).toBe(404)
  })

  it("rejects a token signed with a different purpose's secret (refresh) with 400", async () => {
    // Tokens signed for one purpose must not be accepted for another,
    // even with an otherwise-correct payload.
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    const mailJob = await waitForMailJob((data) => data.email === body.email)
    const realPayload = JSON.parse(
      Buffer.from(mailJob.token.split('.')[1], 'base64url').toString()
    )

    const wrongPurpose = craftToken(
      {
        id: realPayload.id,
        username: realPayload.username,
        email: realPayload.email
      },
      secrets().refresh
    )

    const res = await request(app).patch(
      `${AUTH_BASE}/confirm-signup/${wrongPurpose}`
    )

    expect(res.status).toBe(400)
  })

  it('marks the account verified in the database after a successful confirmation', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    const mailJob = await waitForMailJob((data) => data.email === body.email)

    await request(app).patch(`${AUTH_BASE}/confirm-signup/${mailJob.token}`)

    const stored = await userRepository.findOne({
      where: { email: body.email }
    })

    expect(stored?.isVerified).toBe(true)
    expect(stored?.verificationToken).toBeNull()
  })

  it('lets a freshly-verified user log in immediately', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    const mailJob = await waitForMailJob((data) => data.email === body.email)
    await request(app).patch(`${AUTH_BASE}/confirm-signup/${mailJob.token}`)

    const loginRes = await request(app)
      .post(`${AUTH_BASE}/login`)
      .send({ email: body.email, password: body.password })

    expect(loginRes.status).toBe(200)
  })

  it('rejects reusing an already-consumed token with 400', async () => {
    const body = validSignupBody()
    await request(app).post(`${AUTH_BASE}/signup`).send(body)
    const mailJob = await waitForMailJob((data) => data.email === body.email)

    await request(app).patch(`${AUTH_BASE}/confirm-signup/${mailJob.token}`)

    const secondAttempt = await request(app).patch(
      `${AUTH_BASE}/confirm-signup/${mailJob.token}`
    )

    // NOTE: after the first confirm, verificationToken is cleared to
    // null server-side — so a second attempt actually fails the
    // "!user.verificationToken" check (400) before it would ever reach
    // the "already verified" branch (409). Confirmed from the
    // controller's own check ordering, not assumed casually — flagging
    // since it's a slightly non-obvious consequence of that ordering.
    expect(secondAttempt.status).toBe(400)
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
