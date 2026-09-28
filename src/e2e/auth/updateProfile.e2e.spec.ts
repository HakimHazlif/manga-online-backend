import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue, waitForMailJob } from '../setup/waitForMailJob'
import {
  AUTH_BASE,
  signupAndVerify,
  signupVerifyAndLogin,
  randomUser,
  getCookieValue
} from '../helpers/auth.helpers'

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
})

describe('PATCH /update-username', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('updates the username given the correct current password', async () => {
    const { user, cookieHeader } = await signupVerifyAndLogin()
    const newUsername = `renamed_${Date.now()}`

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
})
