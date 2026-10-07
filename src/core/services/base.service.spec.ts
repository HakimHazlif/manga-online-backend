import { mockRepository } from '../../test/mock/repository.mock'
import { ObjectLiteral } from '../ports/Objectliteral'
import { BaseService } from './base.service'

class TestService extends BaseService<ObjectLiteral> {
  constructor(repo: any) {
    super(repo, 'test')
  }
}

describe('BaseService', () => {
  let service: TestService
  let repository: ReturnType<typeof mockRepository<ObjectLiteral>>

  beforeEach(() => {
    repository = mockRepository<ObjectLiteral>()
    service = new TestService(repository)
  })

  describe('findAll', () => {
    it('should call findAndCount with correct options', async () => {
      repository.findAndCount.mockResolvedValue([[{ id: 1 }], 1])

      const result = await service.findAll()

      expect(repository.findAndCount).toHaveBeenCalled()
      expect(result).toEqual([[{ id: 1 }], 1])
    })

    it('should apply pagination', async () => {
      repository.findAndCount.mockResolvedValue([[], 0])

      await service.findAll(undefined, { offset: 10, limit: 5 })

      expect(repository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 5 })
      )
    })

    it('should apply sorting', async () => {
      repository.findAndCount.mockResolvedValue([[], 0])

      await service.findAll(undefined, undefined, {
        sortBy: 'title',
        sortOrder: 'ASC'
      })

      expect(repository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { title: 'ASC' } })
      )
    })
  })

  describe('findOneById', () => {
    it('should return entity when found', async () => {
      const entity = { id: '1', title: 'One Piece' }
      repository.findOne.mockResolvedValue(entity)
      repository.increment.mockResolvedValue(undefined)

      const result = await service.findOneById({ id: '1' })

      expect(result).toEqual(entity)
      expect(repository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 1 } })
      )
    })

    it('should throw 404 when entity not found', async () => {
      repository.findOne.mockResolvedValue(null)

      await expect(service.findOneById(999)).rejects.toMatchObject({
        statusCode: 404
      })
    })
  })

  describe('createOne', () => {
    it('should call repository create with dto', async () => {
      const dto = { title: 'Naruto' }
      repository.create.mockResolvedValue({ id: 1, ...dto })

      const result = await service.createOne(dto)

      expect(repository.create).toHaveBeenCalledWith(dto)
      expect(result).toEqual({ id: 1, ...dto })
    })
  })

  describe('update', () => {
    it('should strip undefined fields before updating', async () => {
      const dto = { title: 'Naruto', description: undefined }
      repository.findOneAndUpdate.mockResolvedValue({ id: 1, title: 'Naruto' })

      await service.update(1, dto)

      expect(repository.findOneAndUpdate).toHaveBeenCalledWith(
        expect.anything(),
        { title: 'Naruto' } // ✅ undefined stripped
      )
    })
  })

  describe('deleteById', () => {
    it('should call repository delete with id', async () => {
      repository.delete.mockResolvedValue(undefined)

      await service.deleteById(1)

      expect(repository.delete).toHaveBeenCalledWith({ id: 1 })
    })
  })

  describe('increaseViews', () => {
    it('should increment views when table is manga', async () => {
      // override table for this test
      const mangaService = new (class extends BaseService<ObjectLiteral> {
        constructor(repo: any) {
          super(repo, 'manga')
        }
      })(repository)

      repository.findOne.mockResolvedValue({ id: 1 })
      repository.increment.mockResolvedValue(undefined)

      await mangaService.findOneById(1)

      expect(repository.increment).toHaveBeenCalledWith({ id: 1 }, 'views', 1)
    })

    it('should not increment views for other tables', async () => {
      repository.findOne.mockResolvedValue({ id: 1 })
      repository.increment.mockResolvedValue(undefined)

      await service.findOneById(1) // table is 'test'

      expect(repository.increment).not.toHaveBeenCalled()
    })
  })
})
