import { Operator } from '../../core/constants/Operator.enum'
import {
  mockDataSource,
  mockDataSourceManager,
  mockTypeOrmRepo,
  TestEntity
} from '../../test/mock/adapters/typeOrm.mock'
import { TypeOrmDataSourceManager } from './DataSourceManager'
import { TypeOrmRepositoryAdapter } from './typeormRepositoryAdapter'

describe('TypeOrmRepositoryAdapter', () => {
  let adapter: TypeOrmRepositoryAdapter<TestEntity>

  beforeEach(() => {
    jest.clearAllMocks()
    adapter = new TypeOrmRepositoryAdapter(
      TestEntity,
      mockDataSourceManager as any
    )
  })

  describe('constructor', () => {
    it('should get repository from dataSource', () => {
      expect(mockDataSource.getRepository).toHaveBeenCalledWith(TestEntity)
    })

    it('should use singleton DataSourceManager when none provided', () => {
      const getSingletonSpy = jest
        .spyOn(TypeOrmDataSourceManager, 'getInstance')
        .mockReturnValue(mockDataSourceManager as any)

      new TypeOrmRepositoryAdapter(TestEntity)

      expect(getSingletonSpy).toHaveBeenCalled()
      getSingletonSpy.mockRestore()
    })
  })

  describe('find', () => {
    it('should call typeormRepo.find with translated options', async () => {
      const entities = [{ id: 1, title: 'one' }]
      mockTypeOrmRepo.find.mockResolvedValue(entities)

      const result = await adapter.find({ where: { title: 'one' } })

      expect(mockTypeOrmRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { title: 'one' } })
      )
      expect(result).toEqual(entities)
    })

    it('should call find with empty options when none provided', async () => {
      mockTypeOrmRepo.find.mockResolvedValue([])

      await adapter.find()

      expect(mockTypeOrmRepo.find).toHaveBeenCalledWith({})
    })

    it('should translate operators in where clause', async () => {
      mockTypeOrmRepo.find.mockResolvedValue([])

      await adapter.find({ where: { age: { [Operator.GREATER_THAN]: 18 } } })

      expect(mockTypeOrmRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ age: expect.anything() })
        })
      )
    })
  })

  describe('findAndCount', () => {
    it('should call typeormRepo.findAndCount with translated options', async () => {
      mockTypeOrmRepo.findAndCount.mockResolvedValue([[{ id: 1 }], 1])

      const result = await adapter.findAndCount({ where: { title: 'one' } })

      expect(mockTypeOrmRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ where: { title: 'one' } })
      )
      expect(result).toEqual([[{ id: 1 }], 1])
    })

    it('should return empty array and zero count when nothing found', async () => {
      mockTypeOrmRepo.findAndCount.mockResolvedValue([[], 0])

      const result = await adapter.findAndCount()

      expect(result).toEqual([[], 0])
    })
  })

  describe('findOne', () => {
    it('should call typeormRepo.findOne with translated options', async () => {
      const entity = { id: 1, title: 'one' }
      mockTypeOrmRepo.findOne.mockResolvedValue(entity)

      const result = await adapter.findOne({ where: { id: 1 } })

      expect(mockTypeOrmRepo.findOne).toHaveBeenCalled()
      expect(result).toEqual(entity)
    })

    it('should return null when not found', async () => {
      mockTypeOrmRepo.findOne.mockResolvedValue(null)

      const result = await adapter.findOne({ where: { id: 999 } })

      expect(result).toBeNull()
    })

    it('should not include skip and take in findOne options', async () => {
      mockTypeOrmRepo.findOne.mockResolvedValue(null)

      await adapter.findOne({ where: { id: 1 }, skip: 10, take: 20 })

      expect(mockTypeOrmRepo.findOne).toHaveBeenCalledWith(
        expect.not.objectContaining({ skip: 10, take: 20 })
      )
    })
  })

  describe('findOneBy', () => {
    it('should call typeormRepo.findOneBy with translated where', async () => {
      const entity = { id: 1 }
      mockTypeOrmRepo.findOneBy.mockResolvedValue(entity)

      const result = await adapter.findOneBy({ id: 1 })

      expect(mockTypeOrmRepo.findOneBy).toHaveBeenCalledWith({ id: 1 })
      expect(result).toEqual(entity)
    })

    it('should return null when not found', async () => {
      mockTypeOrmRepo.findOneBy.mockResolvedValue(null)

      const result = await adapter.findOneBy({ id: 999 })

      expect(result).toBeNull()
    })
  })

  describe('findOneById', () => {
    it('should call findOneBy with id condition', async () => {
      const entity = { id: 1 }
      mockTypeOrmRepo.findOneBy.mockResolvedValue(entity)

      const result = await adapter.findOneById(1)

      expect(mockTypeOrmRepo.findOneBy).toHaveBeenCalledWith({ id: 1 })
      expect(result).toEqual(entity)
    })

    it('should return null when not found', async () => {
      mockTypeOrmRepo.findOneBy.mockResolvedValue(null)

      const result = await adapter.findOneById(999)

      expect(result).toBeNull()
    })
  })

  describe('getCount', () => {
    it('should return count from findAndCount', async () => {
      mockTypeOrmRepo.findAndCount.mockResolvedValue([
        [{ id: 1 }, { id: 2 }],
        2
      ])

      const result = await adapter.getCount({})

      expect(result).toBe(2)
    })

    it('should return 0 when nothing found', async () => {
      mockTypeOrmRepo.findAndCount.mockResolvedValue([[], 0])

      const result = await adapter.getCount({})

      expect(result).toBe(0)
    })
  })

  describe('create', () => {
    it('should create and save single entity', async () => {
      const dto = { title: 'one' }
      const entity = { id: 1, title: 'one' }
      mockTypeOrmRepo.create.mockReturnValue(entity)
      mockTypeOrmRepo.save.mockResolvedValue(entity)

      const result = await adapter.create(dto)

      expect(mockTypeOrmRepo.create).toHaveBeenCalledWith(dto)
      expect(mockTypeOrmRepo.save).toHaveBeenCalledWith(entity)
      expect(result).toEqual(entity)
    })

    it('should create and save array of entities', async () => {
      const dtos = [{ title: 'one' }, { title: 'two' }]
      const entities = [
        { id: 1, title: 'one' },
        { id: 2, title: 'two' }
      ]
      mockTypeOrmRepo.create.mockReturnValue(entities)
      mockTypeOrmRepo.save.mockResolvedValue(entities)

      const result = await adapter.create(dtos)

      expect(result).toEqual(entities)
    })
  })

  describe('createOne', () => {
    it('should create and save single entity', async () => {
      const dto = { title: 'one' }
      const entity = { id: 1, title: 'one' }
      mockTypeOrmRepo.create.mockReturnValue(entity)
      mockTypeOrmRepo.save.mockResolvedValue(entity)

      const result = await adapter.createOne(dto)

      expect(result).toEqual(entity)
    })
  })

  describe('createMany', () => {
    it('should create and save multiple entities', async () => {
      const dtos = [{ title: 'one' }, { title: 'two' }]
      const entities = [
        { id: 1, title: 'one' },
        { id: 2, title: 'two' }
      ]
      mockTypeOrmRepo.create.mockReturnValue(entities)
      mockTypeOrmRepo.save.mockResolvedValue(entities)

      const result = await adapter.createMany(dtos)

      expect(result).toEqual(entities)
    })
  })

  describe('update', () => {
    it('should find items and update them', async () => {
      const entities = [{ id: 1, title: 'old' }]
      mockTypeOrmRepo.find.mockResolvedValue(entities)
      mockTypeOrmRepo.save.mockResolvedValue([{ id: 1, title: 'new' }])

      const result = await adapter.update({ id: 1 }, { title: 'new' })

      expect(mockTypeOrmRepo.find).toHaveBeenCalled()
      expect(mockTypeOrmRepo.save).toHaveBeenCalled()
      expect(result).toEqual({ id: 1, title: 'new' })
    })

    it('should return single entity when only one updated', async () => {
      const entity = { id: 1, title: 'old' }
      mockTypeOrmRepo.find.mockResolvedValue([entity])
      mockTypeOrmRepo.save.mockResolvedValue([{ id: 1, title: 'new' }])

      const result = await adapter.update({ id: 1 }, { title: 'new' })

      // ✅ returns single item not array when only one result
      expect(Array.isArray(result)).toBe(false)
    })

    it('should return array when multiple entities updated', async () => {
      const entities = [
        { id: 1, title: 'old' },
        { id: 2, title: 'old' }
      ]
      mockTypeOrmRepo.find.mockResolvedValue(entities)
      mockTypeOrmRepo.save.mockResolvedValue(entities)

      const result = await adapter.update({}, { title: 'new' })

      expect(Array.isArray(result)).toBe(true)
    })

    it('should return empty array when no entities found', async () => {
      mockTypeOrmRepo.find.mockResolvedValue([])

      const result = await adapter.update({ id: 999 }, { title: 'new' })

      expect(result).toEqual([])
    })
  })

  describe('findOneAndUpdate', () => {
    it('should find one and update it', async () => {
      const entity = { id: 1, title: 'old' }
      const updated = { id: 1, title: 'new' }
      mockTypeOrmRepo.findOne.mockResolvedValue(entity)
      mockTypeOrmRepo.save.mockResolvedValue(updated)

      const result = await adapter.findOneAndUpdate(
        { where: { id: 1 } },
        { title: 'new' }
      )

      expect(result).toEqual(updated)
    })

    it('should return null when entity not found', async () => {
      mockTypeOrmRepo.findOne.mockResolvedValue(null)

      const result = await adapter.findOneAndUpdate(
        { where: { id: 999 } },
        { title: 'new' }
      )

      expect(result).toBeNull()
    })
  })

  describe('delete', () => {
    it('should delete by where condition and return affected rows', async () => {
      mockTypeOrmRepo.delete.mockResolvedValue({ affected: 1 })

      const result = await adapter.delete({ id: 1 })

      expect(mockTypeOrmRepo.delete).toHaveBeenCalled()
      expect(result).toEqual({ affected: 1 })
    })

    it('should return affected 0 when nothing deleted', async () => {
      mockTypeOrmRepo.delete.mockResolvedValue({ affected: 0 })

      const result = await adapter.delete({ id: 999 })

      expect(result).toEqual({ affected: 0 })
    })

    it('should return affected 0 when result.affected is null', async () => {
      mockTypeOrmRepo.delete.mockResolvedValue({ affected: null })

      const result = await adapter.delete({ id: 1 })

      expect(result).toEqual({ affected: 0 })
    })
  })

  describe('findOneAndDelete', () => {
    it('should find and delete entity', async () => {
      const entity = { id: 1 }
      mockTypeOrmRepo.findOne.mockResolvedValue(entity)
      mockTypeOrmRepo.delete.mockResolvedValue({ affected: 1 })

      const result = await adapter.findOneAndDelete({ id: 1 } as any)

      expect(mockTypeOrmRepo.delete).toHaveBeenCalledWith(entity)
      expect(result).toEqual({ affected: 1 })
    })

    it('should return null when entity not found', async () => {
      mockTypeOrmRepo.findOne.mockResolvedValue(null)

      const result = await adapter.findOneAndDelete({ id: 999 } as any)

      expect(result).toBeNull()
    })
  })

  describe('increment', () => {
    it('should increment property and return affected rows', async () => {
      mockTypeOrmRepo.increment.mockResolvedValue({ affected: 1 })

      const result = await adapter.increment({ id: 1 }, 'views', 1)

      expect(mockTypeOrmRepo.increment).toHaveBeenCalledWith(
        { id: 1 },
        'views',
        1
      )
      expect(result).toEqual({ affected: 1 })
    })

    it('should return affected 0 when nothing incremented', async () => {
      mockTypeOrmRepo.increment.mockResolvedValue({ affected: null })

      const result = await adapter.increment({ id: 999 }, 'views', 1)

      expect(result).toEqual({ affected: 0 })
    })
  })

  describe('getTypeOrmRepository', () => {
    it('should return the underlying typeorm repository', () => {
      const result = adapter.getTypeOrmRepository()

      expect(result).toBe(mockTypeOrmRepo)
    })
  })

  describe('createQueryBuilder', () => {
    it('should return a QueryBuilder instance', () => {
      const mockQb = { select: jest.fn(), where: jest.fn() }
      mockTypeOrmRepo.createQueryBuilder.mockReturnValue(mockQb)

      const result = adapter.createQueryBuilder('test')

      expect(mockTypeOrmRepo.createQueryBuilder).toHaveBeenCalledWith('test')
      expect(result).toBeDefined()
    })
  })
})
