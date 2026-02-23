import {
  mockNext,
  mockRequest,
  mockResponse
} from '../../test/mock/mockMiddleware'
import { setUserFilter } from './setUserFilter.middleware'

describe('setUserFilter middleware', () => {
  it('should pass allowed filters to res.locals.filterQueries', async () => {
    const req = mockRequest({ query: { title: 'one', author: 'sama' } })
    const res = mockResponse()
    const next = mockNext()

    await setUserFilter(req as any, res as any, next)

    expect(res.locals.filterQueries).toEqual({ title: 'one', author: 'sama' })
    expect(next).toHaveBeenCalled()
  })

  it('should strip all excluded fields from filters', async () => {
    const req = mockRequest({
      query: {
        title: 'one',
        password: 'secret',
        refreshToken: 'token',
        refresh_token: 'token',
        passwordResetToken: 'reset',
        password_reset_token: 'reset',
        password_reset_expires: '2025',
        password_changed_at: '2024',
        bio: 'some bio',
        sortBy: 'title',
        sort_by: 'title',
        sort_order: 'ASC',
        limit: '10',
        page: '1'
      }
    })
    const res = mockResponse()
    const next = mockNext()

    await setUserFilter(req as any, res as any, next)

    expect(res.locals.filterQueries).toEqual({ title: 'one' })
    expect(next).toHaveBeenCalled()
  })

  it('should set empty object when all fields are excluded', async () => {
    const req = mockRequest({ query: { password: 'secret', limit: '10' } })
    const res = mockResponse()
    const next = mockNext()

    await setUserFilter(req as any, res as any, next)

    expect(res.locals.filterQueries).toEqual({})
    expect(next).toHaveBeenCalled()
  })

  it('should set empty object when no query params provided', async () => {
    const req = mockRequest()
    const res = mockResponse()
    const next = mockNext()

    await setUserFilter(req as any, res as any, next)

    expect(res.locals.filterQueries).toEqual({})
    expect(next).toHaveBeenCalled()
  })
})
