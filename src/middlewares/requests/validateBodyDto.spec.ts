// middlewares/validateBodyDto.middleware.spec.ts

import { Expose } from 'class-transformer'
import { IsNotEmpty, IsOptional, IsString } from 'class-validator'
import { validateBodyDto } from './validateBodyDto.middleware'
import {
  mockNext,
  mockRequest,
  mockResponse
} from '../../test/mock/mockMiddleware'

// stub DTO for testing
class TestDto {
  @Expose()
  @IsString()
  @IsNotEmpty()
  name: string
}

class TestOptionalDto {
  @Expose()
  @IsString()
  @IsOptional()
  name: string
}

describe('validateBodyDto middleware', () => {
  const middleware = validateBodyDto(TestDto)
  const middlewareWithOptional = validateBodyDto(TestOptionalDto)

  it('should call next with error when body is empty', async () => {
    const req = mockRequest({ body: {} })
    const res = mockResponse()
    const next = mockNext()

    await middleware(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400 })
    )
  })

  it('should call next when body has no allowed and optional fields', async () => {
    const req = mockRequest({ body: { unknownField: 'value' } })
    const res = mockResponse()
    const next = mockNext()

    await middlewareWithOptional(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith()
  })

  it('should call next with error when body has no allowed and NOT optional fields', async () => {
    const req = mockRequest({ body: { unknownField: 'value' } })
    const res = mockResponse()
    const next = mockNext()

    await middleware(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400 })
    )
  })

  it('should call next with error when dto validation fails', async () => {
    const req = mockRequest({ body: { name: '' } }) // empty string fails @IsNotEmpty
    const res = mockResponse()
    const next = mockNext()

    await middleware(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400 })
    )
  })

  it('should call next with when dto validation has optional property', async () => {
    const req = mockRequest({ body: { name: '' } }) // empty string fails @IsNotEmpty
    const res = mockResponse()
    const next = mockNext()

    await middlewareWithOptional(req as any, res as any, next)

    expect(next).toHaveBeenCalledWith()
  })

  it('should set req.body to dto instance and call next when valid', async () => {
    const req = mockRequest({ body: { name: 'John' } })
    const res = mockResponse()
    const next = mockNext()

    await middleware(req as any, res as any, next)

    expect(req.body).toBeInstanceOf(TestDto)
    expect((req.body as TestDto).name).toBe('John')
    expect(next).toHaveBeenCalledWith() // next called with no arguments = success
  })

  it('should strip non-exposed fields from req.body', async () => {
    const req = mockRequest({ body: { name: 'John', password: 'secret' } })
    const res = mockResponse()
    const next = mockNext()

    await middleware(req as any, res as any, next)

    expect(req.body).toBeInstanceOf(TestDto)
    expect((req.body as any)['password']).toBeUndefined() // stripped by excludeExtraneousValues
    expect(next).toHaveBeenCalledWith()
  })
})
