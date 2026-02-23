import {
  mockNext,
  mockRequest,
  mockResponse
} from '../../test/mock/mockMiddleware'
import { validRequiredParams } from './validateRequestParams'

describe('validRequiredParams middleware', () => {
  describe('default params (id)', () => {
    const middleware = validRequiredParams()

    it('should call next when id is a valid number', async () => {
      const req = mockRequest({ params: { id: '1' } })
      const res = mockResponse()
      const next = mockNext()

      await middleware(req as any, res as any, next)

      expect(next).toHaveBeenCalledWith()
    })

    it('should call next with error when id is not numeric', async () => {
      const req = mockRequest({ params: { id: 'abc' } })
      const res = mockResponse()
      const next = mockNext()

      await middleware(req as any, res as any, next)

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 400 })
      )
    })

    it('should call next with error when id is missing', async () => {
      const req = mockRequest({ params: {} })
      const res = mockResponse()
      const next = mockNext()

      await middleware(req as any, res as any, next)

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 400 })
      )
    })
  })

  describe('custom params', () => {
    it('should validate non-numeric required param', async () => {
      const middleware = validRequiredParams([
        { param: 'slug', isNumric: false }
      ])

      const req = mockRequest({ params: { slug: 'one-piece' } })
      const res = mockResponse()
      const next = mockNext()

      await middleware(req as any, res as any, next)

      expect(next).toHaveBeenCalledWith()
    })

    it('should call next with error when non-numeric param is missing', async () => {
      const middleware = validRequiredParams([
        { param: 'slug', isNumric: false }
      ])

      const req = mockRequest({ params: {} })
      const res = mockResponse()
      const next = mockNext()

      await middleware(req as any, res as any, next)

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 400 })
      )
    })

    it('should validate multiple params', async () => {
      const middleware = validRequiredParams([
        { param: 'mangaId', isNumric: true },
        { param: 'chapterId', isNumric: true }
      ])

      const req = mockRequest({ params: { mangaId: '1', chapterId: '5' } })
      const res = mockResponse()
      const next = mockNext()

      await middleware(req as any, res as any, next)

      expect(next).toHaveBeenCalledWith()
    })

    it('should call next with error when one of multiple params is invalid', async () => {
      const middleware = validRequiredParams([
        { param: 'mangaId', isNumric: true },
        { param: 'chapterId', isNumric: true }
      ])

      const req = mockRequest({ params: { mangaId: '1', chapterId: 'abc' } })
      const res = mockResponse()
      const next = mockNext()

      await middleware(req as any, res as any, next)

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 400 })
      )
    })
  })
})
