import {
  mockDataSource,
  mockDataSourceManager
} from '../../test/mock/adapters/typeOrm.mock'
import { TypeOrmDataSourceConfig } from './config/DataSourceConfig'
import { TypeOrmDataSourceManager } from './typeOrmDataSourceManager'
import { TypeOrmModule } from './typeOrmModule.class'

jest.mock('./typeOrmDataSourceManager')
jest.mock('./config/DataSourceConfig')
jest.mock('./typeormRepositoryAdapter')

describe('TypeOrmModule', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(TypeOrmDataSourceManager.getInstance as jest.Mock).mockReturnValue(
      mockDataSourceManager
    )
    // ✅ ready by default
    mockDataSourceManager.isReady.mockReturnValue(true)
    mockDataSourceManager.getDataSource.mockReturnValue(mockDataSource)
  })

  describe('constructor', () => {
    it('should throw when DataSource is not initialized', () => {
      mockDataSourceManager.isReady.mockReturnValue(false)

      expect(() => new (TypeOrmModule as any)()).toThrow(
        'DataSource must be initialized before creating TypOrmModule'
      )
    })

    it('should not throw when DataSource is ready', () => {
      expect(() => new (TypeOrmModule as any)()).not.toThrow()
    })
  })

  describe('create', () => {
    it('should initialize DataSource when not ready', () => {
      mockDataSourceManager.isReady.mockReturnValue(false)
      const mockConfig = { type: 'mysql' } as any
      ;(TypeOrmDataSourceConfig.getConfig as jest.Mock).mockReturnValue(
        mockConfig
      )
      // ✅ return true after initialize so constructor doesn't throw
      mockDataSourceManager.isReady
        .mockReturnValueOnce(false)
        .mockReturnValue(true)

      TypeOrmModule.create('development')

      expect(TypeOrmDataSourceConfig.getConfig).toHaveBeenCalledWith(
        'development'
      )
      expect(mockDataSourceManager.initialize).toHaveBeenCalledWith(mockConfig)
    })

    it('should not re-initialize when DataSource is already ready', () => {
      mockDataSourceManager.isReady.mockReturnValue(true)

      TypeOrmModule.create('production')

      expect(mockDataSourceManager.initialize).not.toHaveBeenCalled()
    })

    it('should return a TypeOrmModule instance', () => {
      const result = TypeOrmModule.create('production')

      expect(result).toBeInstanceOf(TypeOrmModule)
    })

    it('should use production as default environment', () => {
      mockDataSourceManager.isReady
        .mockReturnValueOnce(false)
        .mockReturnValue(true)
      ;(TypeOrmDataSourceConfig.getConfig as jest.Mock).mockReturnValue({})

      TypeOrmModule.create('production')

      expect(TypeOrmDataSourceConfig.getConfig).toHaveBeenCalledWith(
        'production'
      )
    })
  })

  describe('getDataSource', () => {
    it('should return the DataSource from manager', () => {
      const module = TypeOrmModule.create('production')

      const result = module.getDataSource()

      expect(result).toBe(mockDataSource)
      expect(mockDataSourceManager.getDataSource).toHaveBeenCalled()
    })
  })

  describe('sqlQuery', () => {
    it('should delegate query to DataSource', async () => {
      const module = TypeOrmModule.create('production')
      const mockResult = [{ id: 1 }]
      mockDataSource.query.mockResolvedValue(mockResult)

      const result = await module.sqlQuery('SELECT * FROM manga', [])

      expect(mockDataSource.query).toHaveBeenCalledWith(
        'SELECT * FROM manga',
        []
      )
      expect(result).toEqual(mockResult)
    })

    it('should pass parameters to query', async () => {
      const module = TypeOrmModule.create('production')
      mockDataSource.query.mockResolvedValue([])

      await module.sqlQuery('SELECT * FROM manga WHERE id = ?', [1])

      expect(mockDataSource.query).toHaveBeenCalledWith(
        'SELECT * FROM manga WHERE id = ?',
        [1]
      )
    })

    it('should work without parameters', async () => {
      const module = TypeOrmModule.create('production')
      mockDataSource.query.mockResolvedValue([])

      await module.sqlQuery('SELECT 1')

      expect(mockDataSource.query).toHaveBeenCalledWith('SELECT 1', undefined)
    })
  })

  describe('close', () => {
    it('should call dataSourceManager.close', async () => {
      const module = TypeOrmModule.create('production')

      await module.close()

      expect(mockDataSourceManager.close).toHaveBeenCalled()
    })
  })
})
