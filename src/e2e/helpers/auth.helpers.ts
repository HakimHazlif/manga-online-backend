import request from 'supertest'
import { app } from '../../app'
import { waitForMailJob } from '../setup/waitForMailJob'
import jwt, { SignOptions } from 'jsonwebtoken'
import { Config } from '../../config/config'

export const AUTH_BASE = '/api/v4/auth'

export interface TestUser {
  id?: string
  username: string
  email: string
  password: string
}

export function randomUser(): TestUser {
  const id = `${Date.now()}_${Math.floor(Math.random() * 1000000)}`
  return {
    username: `tester_${id}`,
    email: `tester_${id}@example.com`,
    password: 'Password123!'
  }
}

export const validSignupBody = () => ({
  username: `tester_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
  email: `tester_${Date.now()}_${Math.floor(Math.random() * 10000)}@example.com`,
  password: 'Password123!'
})

/** Signs up a fresh user and confirms them via the queued verification token. */
export async function signupAndVerify(
  user: TestUser = randomUser()
): Promise<TestUser> {
  await request(app).post(`${AUTH_BASE}/signup`).send(user)
  const mailJob = await waitForMailJob((data) => data.email === user.email)
  await request(app).patch(`${AUTH_BASE}/confirm-signup/${mailJob.token}`)
  return user
}

/** Splits a Set-Cookie response header array down to `name=value` pairs joined for reuse in a later request. */
export function toCookieHeader(setCookieHeader: string[]): string {
  return setCookieHeader.map((c) => c.split(';')[0]).join('; ')
}

export function getCookieValue(
  setCookieHeader: string[] | undefined,
  name: string
): string | undefined {
  const raw = setCookieHeader?.find((c) => c.startsWith(`${name}=`))
  if (!raw) return undefined
  return raw.split(';')[0].split('=').slice(1).join('=')
}

/** Signs up, verifies, and logs in — returns the cookie header ready to attach to further requests. */
export async function signupVerifyAndLogin(
  user: TestUser = randomUser()
): Promise<{ user: TestUser; cookieHeader: string; setCookie: string[] }> {
  const verifiedUser = await signupAndVerify(user)

  const loginRes = await request(app)
    .post(`${AUTH_BASE}/login`)
    .send({ email: verifiedUser.email, password: verifiedUser.password })

  const setCookie = loginRes.headers['set-cookie'] as unknown as string[]

  return {
    user: verifiedUser,
    cookieHeader: toCookieHeader(setCookie),
    setCookie
  }
}

export function craftToken(
  payload: Record<string, unknown>,
  secret: string,
  expiresIn: SignOptions['expiresIn'] = '1h'
): string {
  return jwt.sign(payload, secret, { expiresIn })
}

export function secrets() {
  const config = Config.getInstance()
  return {
    access: config.jwtAccessSecret,
    refresh: config.jwtRefreshSecret,
    verification: config.jwtVerificationSecret
  }
}
