// middlewares/restrictToUser.middleware.spec.ts

import {
  mockNext,
  mockRequest,
  mockResponse
} from '../../test/mock/mockMiddleware'
import { restrictToUser } from './restrictToUser.middleware'

describe('restrictToUser middleware', () => {
  it('should call next when roleId is 1', async () => {
    const req = mockRequest({ user: { roleId: 1 } })
    const res = mockResponse()
    const next = mockNext()

    await restrictToUser(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith()
  })

  it('should call next when roleId is 2', async () => {
    const req = mockRequest({ user: { roleId: 2 } })
    const res = mockResponse()
    const next = mockNext()

    await restrictToUser(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith()
  })

  it('should call next with 403 error when roleId is 3', async () => {
    const req = mockRequest({ user: { roleId: 3 } })
    const res = mockResponse()
    const next = mockNext()

    await restrictToUser(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403 })
    )
  })

  it('should call next with 403 error when roleId is 4', async () => {
    const req = mockRequest({ user: { roleId: 4 } })
    const res = mockResponse()
    const next = mockNext()

    await restrictToUser(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403 })
    )
  })

  it('should default to roleId 4 and return 403 when user is undefined', async () => {
    const req = mockRequest({ user: undefined })
    const res = mockResponse()
    const next = mockNext()

    await restrictToUser(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403 })
    )
  })

  it('should default to roleId 4 and return 403 when roleId is undefined', async () => {
    const req = mockRequest({ user: {} })
    const res = mockResponse()
    const next = mockNext()

    await restrictToUser(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403 })
    )
  })
})
