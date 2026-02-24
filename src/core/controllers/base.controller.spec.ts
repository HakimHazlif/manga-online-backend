import { mockNext, mockRequest, mockResponse } from '../../test/mock/http.mock'
import { mockService } from '../../test/mock/service.mock'
import { ObjectLiteral } from '../ports/Objectliteral'
import { BaseController } from './base.controller'

class TestController extends BaseController<ObjectLiteral, typeof mockService> {
  constructor() {
    super(mockService)
  }
}

describe('BaseController', () => {
  let controller: TestController

  beforeEach(() => {
    controller = new TestController()
    jest.clearAllMocks()
  })

  describe('findAll', () => {
    it('should call service.findAll with filters, pagination and sortation', async () => {
      mockService.findAll.mockResolvedValue([[{ id: 1 }], 1])
      const req = mockRequest()
      const res = mockResponse()
      const next = mockNext()

      await controller.findAll(req as any, res as any, next)

      expect(mockService.findAll).toHaveBeenCalledWith(
        res.locals.filterQueries,
        res.locals.pagination,
        res.locals.sortation
      )
    })

    it('should send response with results and metadata', async () => {
      mockService.findAll.mockResolvedValue([[{ id: 1 }, { id: 2 }], 2])
      const req = mockRequest()
      const res = mockResponse()
      const next = mockNext()

      await controller.findAll(req as any, res as any, next)

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ data: [{ id: 1 }, { id: 2 }] })
      )
    })
  })

  describe('findOneById', () => {
    it('should call service.findOneById with numeric id', async () => {
      mockService.findOneById.mockResolvedValue({ id: 1 })
      const req = mockRequest({ params: { id: '1' } })
      const res = mockResponse()
      const next = mockNext()

      await controller.findOneById(req as any, res as any, next)

      expect(mockService.findOneById).toHaveBeenCalledWith(1)
    })

    it('should pass relations when set on req', async () => {
      mockService.findOneById.mockResolvedValue({ id: 1 })
      const req = mockRequest({
        params: { id: '1' },
        relations: ['author', 'category']
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.findOneById(req as any, res as any, next)

      expect(mockService.findOneById).toHaveBeenCalledWith(
        1,
        'author',
        'category'
      )
    })

    it('should send ok response when result found', async () => {
      const entity = { id: 1, title: 'One Piece' }
      mockService.findOneById.mockResolvedValue(entity)
      const req = mockRequest({ params: { id: '1' } })
      const res = mockResponse()
      const next = mockNext()

      await controller.findOneById(req as any, res as any, next)

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ data: entity })
      )
    })
  })

  describe('findOneBySlug', () => {
    it('should call service.findOneBySlug with slug', async () => {
      mockService.findOneBySlug.mockResolvedValue({ id: 1, slug: 'one-piece' })
      const req = mockRequest({ params: { slug: 'one-piece' } })
      const res = mockResponse()
      const next = mockNext()

      await controller.findOneBySlug(req as any, res as any, next)

      expect(mockService.findOneBySlug).toHaveBeenCalledWith('one-piece')
    })

    it('should send ok response when result found', async () => {
      const entity = { id: 1, slug: 'one-piece' }
      mockService.findOneBySlug.mockResolvedValue(entity)
      const req = mockRequest({ params: { slug: 'one-piece' } })
      const res = mockResponse()
      const next = mockNext()

      await controller.findOneBySlug(req as any, res as any, next)

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ data: entity })
      )
    })
  })

  describe('creat', () => {
    it('should call service.createOne with body', async () => {
      const dto = { title: 'Naruto' }
      mockService.createOne.mockResolvedValue({ id: 1, ...dto })
      const req = mockRequest({ body: dto })
      const res = mockResponse()
      const next = mockNext()

      await controller.creat(req as any, res as any, next)

      expect(mockService.createOne).toHaveBeenCalledWith(dto)
    })

    it('should send 201 created response', async () => {
      const entity = { id: 1, title: 'Naruto' }
      mockService.createOne.mockResolvedValue(entity)
      const req = mockRequest({ body: { title: 'Naruto' } })
      const res = mockResponse()
      const next = mockNext()

      await controller.creat(req as any, res as any, next)

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ data: entity })
      )
    })
  })

  describe('update', () => {
    it('should call service.update with numeric id and body', async () => {
      const dto = { title: 'Naruto Shippuden' }
      mockService.update.mockResolvedValue({ id: 1, ...dto })
      const req = mockRequest({ params: { id: '1' }, body: dto })
      const res = mockResponse()
      const next = mockNext()

      await controller.update(req as any, res as any, next)

      expect(mockService.update).toHaveBeenCalledWith(1, dto)
    })

    it('should send ok response with updated entity', async () => {
      const entity = { id: 1, title: 'Naruto Shippuden' }
      mockService.update.mockResolvedValue(entity)
      const req = mockRequest({
        params: { id: '1' },
        body: { title: 'Naruto Shippuden' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.update(req as any, res as any, next)

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ data: entity })
      )
    })
  })

  describe('delete', () => {
    it('should call service.deleteById with numeric id', async () => {
      mockService.deleteById.mockResolvedValue(undefined)
      const req = mockRequest({ params: { id: '1' } })
      const res = mockResponse()
      const next = mockNext()

      await controller.delete(req as any, res as any, next)

      expect(mockService.deleteById).toHaveBeenCalledWith(1)
    })

    it('should send 204 status', async () => {
      mockService.deleteById.mockResolvedValue(undefined)
      const req = mockRequest({ params: { id: '1' } })
      const res = mockResponse()
      const next = mockNext()

      await controller.delete(req as any, res as any, next)

      expect(res.sendStatus).toHaveBeenCalledWith(204)
    })
  })

  describe('includeRelations', () => {
    it('should set relations on req and call next', async () => {
      const req = mockRequest()
      const res = mockResponse()
      const next = mockNext()

      await controller.includeRelations('author', 'category')(
        req as any,
        res as any,
        next
      )

      expect((req as any).relations).toEqual(['author', 'category'])
      expect(next).toHaveBeenCalledWith()
    })

    it('should set empty relations when none provided', async () => {
      const req = mockRequest()
      const res = mockResponse()
      const next = mockNext()

      await controller.includeRelations()(req as any, res as any, next)

      expect((req as any).relations).toEqual([])
      expect(next).toHaveBeenCalledWith()
    })
  })
})
