import { DataSource } from 'typeorm'
import { mockConfig } from '../../test/mock/adapters/typeOrm.mock'
import { TypeOrmDataSourceManager } from './typeOrmDataSourceManager'

jest.mock('typeorm', () => ({
  DataSource: jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue(undefined),
    destroy: jest.fn().mockResolvedValue(undefined)
  }))
}))

describe('TypeOrmDataSourceManager', () => {
  let manager: TypeOrmDataSourceManager

  beforeEach(() => {
    // ✅ reset singleton instance between tests
    ;(TypeOrmDataSourceManager as any).instance = null
    jest.clearAllMocks()
    manager = TypeOrmDataSourceManager.getInstance()
  })

  describe('getInstance', () => {
    it('should return the same instance on multiple calls', () => {
      const instance1 = TypeOrmDataSourceManager.getInstance()
      const instance2 = TypeOrmDataSourceManager.getInstance()

      expect(instance1).toBe(instance2)
    })

    it('should return a TypeOrmDataSourceManager instance', () => {
      expect(manager).toBeInstanceOf(TypeOrmDataSourceManager)
    })
  })

  describe('initialize', () => {
    it('should create a new DataSource with given config', () => {
      manager.initialize(mockConfig)

      expect(DataSource).toHaveBeenCalledWith(mockConfig)
    })

    it('should return the DataSource', () => {
      const dataSource = manager.initialize(mockConfig)

      expect(dataSource).toBeDefined()
    })

    it('should set isReady to true after initialization', () => {
      manager.initialize(mockConfig)

      expect(manager.isReady()).toBe(true)
    })

    it('should return existing DataSource if already initialized', () => {
      const first = manager.initialize(mockConfig)
      const second = manager.initialize(mockConfig)

      // ✅ DataSource constructor should only be called once
      expect(DataSource).toHaveBeenCalledTimes(1)
      expect(first).toBe(second)
    })

    it('should call dataSource.initialize()', () => {
      const dataSource = manager.initialize(mockConfig)

      expect(dataSource.initialize).toHaveBeenCalled()
    })
  })

  describe('getDataSource', () => {
    it('should return the DataSource after initialization', () => {
      const initialized = manager.initialize(mockConfig)
      const retrieved = manager.getDataSource()

      expect(retrieved).toBe(initialized)
    })

    it('should throw when called before initialization', () => {
      expect(() => manager.getDataSource()).toThrow(
        'DataSource not initailized. Call initialize() first.'
      )
    })
  })

  describe('isReady', () => {
    it('should return false before initialization', () => {
      expect(manager.isReady()).toBe(false)
    })

    it('should return true after initialization', () => {
      manager.initialize(mockConfig)

      expect(manager.isReady()).toBe(true)
    })

    it('should return false after reset', () => {
      manager.initialize(mockConfig)
      manager.reset()

      expect(manager.isReady()).toBe(false)
    })
  })

  describe('close', () => {
    it('should call dataSource.destroy()', async () => {
      const dataSource = manager.initialize(mockConfig)

      await manager.close()

      expect(dataSource.destroy).toHaveBeenCalled()
    })

    it('should reset state after closing', async () => {
      manager.initialize(mockConfig)

      await manager.close()

      expect(manager.isReady()).toBe(false)
    })

    it('should do nothing when not initialized', async () => {
      await expect(manager.close()).resolves.not.toThrow()
    })
  })

  describe('reset', () => {
    it('should clear dataSource and isInitialized', () => {
      manager.initialize(mockConfig)
      manager.reset()

      expect(manager.isReady()).toBe(false)
      expect(() => manager.getDataSource()).toThrow()
    })
  })
})
