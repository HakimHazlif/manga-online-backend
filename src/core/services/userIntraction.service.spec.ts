import { mockOrmModule } from '../../test/mock/ormModule.mock'
import { mockRepository } from '../../test/mock/repository.mock'
import { ObjectLiteral } from '../ports/Objectliteral'
import { UserInteractionService } from './userInteraction.service'

class TestUserInteractionService extends UserInteractionService<ObjectLiteral> {
  constructor(repo: any, ormModule: any) {
    super(repo, 'test', ormModule)
  }
}

describe('UserInteractionService', () => {
  let service: TestUserInteractionService
  let repository: ReturnType<typeof mockRepository<ObjectLiteral>>

  beforeEach(() => {
    repository = mockRepository<ObjectLiteral>()
    service = new TestUserInteractionService(repository, mockOrmModule)
    jest.clearAllMocks()
  })

  describe('getInteractionCount', () => {
    describe('type: bookmarks', () => {
      it('should query bookmarks with manga_id when category is manga', async () => {
        mockOrmModule.sqlQuery.mockResolvedValue({ count: 5 })

        const result = await service.getInteractionCount(
          1,
          'bookmarks',
          'manga'
        )

        expect(mockOrmModule.sqlQuery).toHaveBeenCalledWith(
          expect.stringContaining('FROM bookmarks'),
          [1]
        )
        expect(mockOrmModule.sqlQuery).toHaveBeenCalledWith(
          expect.stringContaining('manga_id'),
          [1]
        )
        expect(result).toBe(5)
      })

      it('should query bookmarks with chapter_id when category is chapters', async () => {
        mockOrmModule.sqlQuery.mockResolvedValue({ count: 3 })

        const result = await service.getInteractionCount(
          1,
          'bookmarks',
          'chapters'
        )

        expect(mockOrmModule.sqlQuery).toHaveBeenCalledWith(
          expect.stringContaining('FROM bookmarks'),
          [1]
        )
        expect(mockOrmModule.sqlQuery).toHaveBeenCalledWith(
          expect.stringContaining('chapter_id'),
          [1]
        )
        expect(result).toBe(3)
      })
    })

    describe('type: favorites', () => {
      it('should query favorites with manga_id when category is manga', async () => {
        mockOrmModule.sqlQuery.mockResolvedValue({ count: 10 })

        const result = await service.getInteractionCount(
          2,
          'favorites',
          'manga'
        )

        expect(mockOrmModule.sqlQuery).toHaveBeenCalledWith(
          expect.stringContaining('FROM favorites'),
          [2]
        )
        expect(result).toBe(10)
      })

      it('should query favorites with chapter_id when category is chapters', async () => {
        mockOrmModule.sqlQuery.mockResolvedValue({ count: 7 })

        const result = await service.getInteractionCount(
          2,
          'favorites',
          'chapters'
        )

        expect(mockOrmModule.sqlQuery).toHaveBeenCalledWith(
          expect.stringContaining('chapter_id'),
          [2]
        )
        expect(result).toBe(7)
      })
    })

    describe('type: ratings', () => {
      it('should always query ratings with manga_id regardless of category', async () => {
        mockOrmModule.sqlQuery.mockResolvedValue({ count: 8 })

        const result = await service.getInteractionCount(
          3,
          'ratings',
          'chapters'
        )

        expect(mockOrmModule.sqlQuery).toHaveBeenCalledWith(
          expect.stringContaining('FROM ratings'),
          [3]
        )
        // ✅ ratings always use manga_id even when category is chapters
        expect(mockOrmModule.sqlQuery).toHaveBeenCalledWith(
          expect.stringContaining('manga_id'),
          [3]
        )
        expect(result).toBe(8)
      })
    })

    describe('edge cases', () => {
      it('should return 0 when result is null', async () => {
        mockOrmModule.sqlQuery.mockResolvedValue(null)

        const result = await service.getInteractionCount(
          1,
          'bookmarks',
          'manga'
        )

        expect(result).toBe(0)
      })

      it('should return 0 when count is undefined', async () => {
        mockOrmModule.sqlQuery.mockResolvedValue({})

        const result = await service.getInteractionCount(
          1,
          'bookmarks',
          'manga'
        )

        expect(result).toBe(0)
      })

      it('should return 0 when count is 0', async () => {
        mockOrmModule.sqlQuery.mockResolvedValue({ count: 0 })

        const result = await service.getInteractionCount(
          1,
          'favorites',
          'manga'
        )

        expect(result).toBe(0)
      })
    })
  })
})
