import AppError from '../../../utils/error/AppError'
import {
  ADMIN_PROTECTED_MESSAGE,
  assertCanModerate,
  isAdminTarget,
  SELF_ACTION_MESSAGE
} from './userProtection'

describe('userProtection', () => {
  const actor = { id: 'actor' }

  it('refuses an ADMIN target, even for another ADMIN actor', () => {
    expect(() =>
      assertCanModerate(actor, { id: 'target', role: { name: 'ADMIN' } })
    ).toThrow(new AppError(ADMIN_PROTECTED_MESSAGE, 403))
  })

  it('refuses the actor acting on their own account', () => {
    expect(() =>
      assertCanModerate(actor, { id: 'actor', role: { name: 'USER' } })
    ).toThrow(new AppError(SELF_ACTION_MESSAGE, 403))
  })

  it('allows any other target', () => {
    expect(() =>
      assertCanModerate(actor, { id: 'target', role: { name: 'USER' } })
    ).not.toThrow()
  })

  it('treats a target without a role as not an ADMIN', () => {
    expect(isAdminTarget({ id: 't' })).toBe(false)
  })
})

describe('isAdminTarget', () => {
  it.each(['ADMIN', 'Admin', 'admin'])('protects a role named %s', (name) => {
    expect(isAdminTarget({ id: 't', role: { name } })).toBe(true)
  })
})
