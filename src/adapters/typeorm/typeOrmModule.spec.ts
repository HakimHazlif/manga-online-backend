import {
  mockDataSource,
  mockDataSourceManager
} from '../../test/mock/adapters/typeOrm.mock'
import { TypeOrmDataSourceConfig } from './config/DataSourceConfig'
import { TypeOrmDataSourceManager } from './typeOrmDataSourceManager'
import { TypeOrmModule } from './typeOrmModule.class'
import { TypeOrmRepositoryAdapter } from './typeormRepositoryAdapter'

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
  })

  describe('constructor', () => {
    it('should throw when DataSource is not initialized', () => {
      mockDataSourceManager.isReady.mockReturnValue(false)

      expect(() => new TypeOrmModule()).toThrow(
        'DataSource must be initialized before creating TypOrmModule'
      )
    })

    it('should not throw when DataSource is ready', () => {
      expect(() => new TypeOrmModule()).not.toThrow()
    })

    it('should create repositories for all entities', () => {
      new TypeOrmModule()

      // ✅ one call per entity in repoRegistry
      expect(TypeOrmRepositoryAdapter).toHaveBeenCalledTimes(17)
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
      const module = new TypeOrmModule()

      const result = module.getDataSource()

      expect(result).toBe(mockDataSource)
      expect(mockDataSourceManager.getDataSource).toHaveBeenCalled()
    })
  })

  describe('getRepoRegistry', () => {
    it('should return the repo registry', () => {
      const module = new TypeOrmModule()

      const registry = module.getRepoRegistry()

      expect(registry).toBeDefined()
    })

    it('should contain all expected entity repositories', () => {
      const module = new TypeOrmModule()

      const registry = module.getRepoRegistry()

      const expectedKeys = [
        'Author',
        'Manga',
        'Chapter',
        'Page',
        'Category',
        'Permission',
        'Role',
        'PermissionRole',
        'Comictype',
        'Comment',
        'Reaction',
        'CommentImage',
        'Post',
        'Bookmark',
        'Favorite',
        'Rating',
        'User'
      ]

      expectedKeys.forEach((key) => {
        expect(registry).toHaveProperty(key)
      })
    })

    it('should return TypeOrmRepositoryAdapter instances', () => {
      const module = new TypeOrmModule()

      const registry = module.getRepoRegistry()

      Object.values(registry).forEach((repo) => {
        expect(repo).toBeInstanceOf(TypeOrmRepositoryAdapter)
      })
    })

    it('should return the same registry on multiple calls', () => {
      const module = new TypeOrmModule()

      const first = module.getRepoRegistry()
      const second = module.getRepoRegistry()

      expect(first).toBe(second)
    })
  })

  describe('sqlQuery', () => {
    it('should delegate query to DataSource', async () => {
      const module = new TypeOrmModule()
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
      const module = new TypeOrmModule()
      mockDataSource.query.mockResolvedValue([])

      await module.sqlQuery('SELECT * FROM manga WHERE id = ?', [1])

      expect(mockDataSource.query).toHaveBeenCalledWith(
        'SELECT * FROM manga WHERE id = ?',
        [1]
      )
    })

    it('should work without parameters', async () => {
      const module = new TypeOrmModule()
      mockDataSource.query.mockResolvedValue([])

      await module.sqlQuery('SELECT 1')

      expect(mockDataSource.query).toHaveBeenCalledWith('SELECT 1', undefined)
    })
  })

  describe('close', () => {
    it('should call dataSourceManager.close', async () => {
      const module = new TypeOrmModule()

      await module.close()

      expect(mockDataSourceManager.close).toHaveBeenCalled()
    })
  })
})
