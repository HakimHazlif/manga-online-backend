import { IBookmark } from '../../features/bookmark/bookmark.interface'
import { BookmarkStatus } from '../../features/bookmark/enums/BookmarkStatus'
import { mockNext, mockRequest, mockResponse } from '../../test/mock/http.mock'
import { mockUserIntractionService } from '../../test/mock/service.mock'
import { UserInteractionController } from './userIntraction.controller'

class TestController extends UserInteractionController<IBookmark, any> {
  constructor() {
    super(mockUserIntractionService)
  }
}

describe('UserInteractionController', () => {
  let controller: TestController

  beforeEach(() => {
    controller = new TestController()
    jest.clearAllMocks()
  })

  describe('addToCollection', () => {
    it('should create with mangaId when category is manga', async () => {
      mockUserIntractionService.createOne.mockResolvedValue({ id: 1 })
      const req = mockRequest({
        baseUrl: '/api/v1/manga/5/bookmarks',
        params: { id: '5' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.addToCollection(req as any, res as any, next)

      expect(mockUserIntractionService.createOne).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 1, mangaId: 5, chapterId: null })
      )
    })

    it('should create with chapterId when category is chapters', async () => {
      mockUserIntractionService.createOne.mockResolvedValue({ id: 1 })
      const req = mockRequest({
        baseUrl: '/api/v1/chapters/3/bookmarks',
        params: { id: '3' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.addToCollection(req as any, res as any, next)

      expect(mockUserIntractionService.createOne).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 1, mangaId: null, chapterId: 3 })
      )
    })

    it('should set default BookmarkStatus.OnHold when category is bookmarks and no status in body', async () => {
      mockUserIntractionService.createOne.mockResolvedValue({ id: 1 })
      const req = mockRequest({
        baseUrl: '/api/v1/manga/5/bookmarks',
        params: { id: '5' },
        body: {}
      })
      // override currentCategory to bookmarks
      req.baseUrl = '/api/v1/bookmarks/5/bookmarks'
      const res = mockResponse()
      const next = mockNext()

      await controller.addToCollection(req as any, res as any, next)

      expect(mockUserIntractionService.createOne).toHaveBeenCalledWith(
        expect.objectContaining({ status: BookmarkStatus.OnHold })
      )
    })

    it('should set status from body when category is bookmarks', async () => {
      mockUserIntractionService.createOne.mockResolvedValue({ id: 1 })
      const req = mockRequest({
        baseUrl: '/api/v1/bookmarks/5/bookmarks',
        params: { id: '5' },
        body: { status: BookmarkStatus.Reading }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.addToCollection(req as any, res as any, next)

      expect(mockUserIntractionService.createOne).toHaveBeenCalledWith(
        expect.objectContaining({ status: BookmarkStatus.Reading })
      )
    })

    it('should send 201 created response', async () => {
      const entity = { id: 1, userId: 1, mangaId: 5 }
      mockUserIntractionService.createOne.mockResolvedValue(entity)
      const req = mockRequest({
        baseUrl: '/api/v1/manga/5/bookmarks',
        params: { id: '5' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.addToCollection(req as any, res as any, next)

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ data: entity })
      )
    })
  })

  describe('findOwn', () => {
    it('should find with mangaId when path is manga', async () => {
      mockUserIntractionService.findOneBy.mockResolvedValue({ id: 1 })
      const req = mockRequest({
        baseUrl: '/api/v1/manga/5/bookmarks',
        params: { id: '5' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.findOwn(req as any, res as any, next)

      expect(mockUserIntractionService.findOneBy).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 1, mangaId: 5, chapterId: null })
      )
    })

    it('should find with chapterId when path is chapters', async () => {
      mockUserIntractionService.findOneBy.mockResolvedValue({ id: 1 })
      const req = mockRequest({
        baseUrl: '/api/v1/chapters/3/bookmarks',
        params: { id: '3' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.findOwn(req as any, res as any, next)

      expect(mockUserIntractionService.findOneBy).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 1, mangaId: null, chapterId: 3 })
      )
    })

    it('should send ok response with found item', async () => {
      const entity = { id: 1, userId: 1, mangaId: 5 }
      mockUserIntractionService.findOneBy.mockResolvedValue(entity)
      const req = mockRequest({
        baseUrl: '/api/v1/manga/5/bookmarks',
        params: { id: '5' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.findOwn(req as any, res as any, next)

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ data: entity })
      )
    })
  })

  describe('getInteractionCount', () => {
    it('should return count for valid category and type', async () => {
      mockUserIntractionService.getInteractionCount.mockResolvedValue(10)
      const req = mockRequest({
        baseUrl: '/api/v1/manga/5/bookmarks',
        params: { id: '5' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.getInteractionCount(req as any, res as any, next)

      expect(
        mockUserIntractionService.getInteractionCount
      ).toHaveBeenCalledWith(5, 'bookmarks', 'manga')
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ data: { count: 10 } })
      )
    })

    it('should call next with 400 when category is invalid', async () => {
      const req = mockRequest({
        baseUrl: '/api/v1/invalid/5/bookmarks',
        params: { id: '5' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.getInteractionCount(req as any, res as any, next)

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 400 })
      )
      expect(
        mockUserIntractionService.getInteractionCount
      ).not.toHaveBeenCalled()
    })

    it('should call next with 400 when type is invalid', async () => {
      const req = mockRequest({
        baseUrl: '/api/v1/manga/5/invalid',
        params: { id: '5' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.getInteractionCount(req as any, res as any, next)

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 400 })
      )
      expect(
        mockUserIntractionService.getInteractionCount
      ).not.toHaveBeenCalled()
    })

    it('should work for favorites type', async () => {
      mockUserIntractionService.getInteractionCount.mockResolvedValue(5)
      const req = mockRequest({
        baseUrl: '/api/v1/manga/5/favorites',
        params: { id: '5' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.getInteractionCount(req as any, res as any, next)

      expect(
        mockUserIntractionService.getInteractionCount
      ).toHaveBeenCalledWith(5, 'favorites', 'manga')
    })

    it('should work for ratings type', async () => {
      mockUserIntractionService.getInteractionCount.mockResolvedValue(3)
      const req = mockRequest({
        baseUrl: '/api/v1/chapters/3/ratings',
        params: { id: '3' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.getInteractionCount(req as any, res as any, next)

      expect(
        mockUserIntractionService.getInteractionCount
      ).toHaveBeenCalledWith(3, 'ratings', 'chapters')
    })
  })

  describe('removeFromCollection', () => {
    it('should delete with mangaId when path is manga', async () => {
      mockUserIntractionService.deleteBy.mockResolvedValue(undefined)
      const req = mockRequest({
        baseUrl: '/api/v1/manga/5/bookmarks',
        params: { id: '5' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.removeFromCollection(req as any, res as any, next)

      expect(mockUserIntractionService.deleteBy).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 1, mangaId: 5, chapterId: null })
      )
    })

    it('should delete with chapterId when path is chapters', async () => {
      mockUserIntractionService.deleteBy.mockResolvedValue(undefined)
      const req = mockRequest({
        baseUrl: '/api/v1/chapters/3/bookmarks',
        params: { id: '3' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.removeFromCollection(req as any, res as any, next)

      expect(mockUserIntractionService.deleteBy).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 1, mangaId: null, chapterId: 3 })
      )
    })

    it('should send 204 status after deletion', async () => {
      mockUserIntractionService.deleteBy.mockResolvedValue(undefined)
      const req = mockRequest({
        baseUrl: '/api/v1/manga/5/bookmarks',
        params: { id: '5' }
      })
      const res = mockResponse()
      const next = mockNext()

      await controller.removeFromCollection(req as any, res as any, next)

      expect(res.sendStatus).toHaveBeenCalledWith(204)
    })
  })
})
