import { TypeOrmDataSourceConfig } from './DataSourceConfig'

describe('TypeOrmDataSourceConfig', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      MYSQL_HOST: 'test-host',
      MYSQL_PORT: '3307',
      MYSQL_USER: 'test-user',
      MYSQL_PASSWORD: 'test-password',
      MYSQL_DATABASE: 'test-db'
    }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  describe('production', () => {
    it('should return production config with synchronize false', () => {
      const config = TypeOrmDataSourceConfig.getConfig('production')

      expect(config.synchronize).toBe(false)
    })

    it('should use env variables', () => {
      const config = TypeOrmDataSourceConfig.getConfig('production') as any

      expect(config.host).toBe('test-host')
      expect(config.port).toBe(3307)
      expect(config.username).toBe('test-user')
      expect(config.password).toBe('test-password')
      expect(config.database).toBe('test-db')
    })

    it('should default to localhost when MYSQL_HOST is not set', () => {
      delete process.env.MYSQL_HOST
      const config = TypeOrmDataSourceConfig.getConfig('production') as any

      expect(config.host).toBe('localhost')
    })

    it('should default to port 3306 when MYSQL_PORT is not set', () => {
      delete process.env.MYSQL_PORT
      const config = TypeOrmDataSourceConfig.getConfig('production') as any

      expect(config.port).toBe(3306)
    })
  })

  describe('development', () => {
    it('should return development config with synchronize true', () => {
      const config = TypeOrmDataSourceConfig.getConfig('development')

      expect(config.synchronize).toBe(true)
    })

    it('should use env variables', () => {
      const config = TypeOrmDataSourceConfig.getConfig('development') as any

      expect(config.host).toBe('test-host')
      expect(config.port).toBe(3307)
      expect(config.username).toBe('test-user')
      expect(config.password).toBe('test-password')
      expect(config.database).toBe('test-db')
    })
  })

  describe('test', () => {
    it('should use manga_online_e2e as database', () => {
      const config = TypeOrmDataSourceConfig.getConfig('test') as any

      expect(config.database).toBe('manga_online_e2e')
    })

    it('should have synchronize false', () => {
      const config = TypeOrmDataSourceConfig.getConfig('test')

      expect(config.synchronize).toBe(false)
    })

    it('should have dropSchema false', () => {
      const config = TypeOrmDataSourceConfig.getConfig('test') as any

      expect(config.dropSchema).toBe(false)
    })
  })

  describe('e2e', () => {
    it('should return same config as test', () => {
      const testConfig = TypeOrmDataSourceConfig.getConfig('test')
      const e2eConfig = TypeOrmDataSourceConfig.getConfig('e2e')

      expect(e2eConfig).toEqual(testConfig)
    })
  })

  describe('unknown environment', () => {
    it('should fallback to production config', () => {
      const config = TypeOrmDataSourceConfig.getConfig('unknown' as any)

      expect(config.synchronize).toBe(false)
    })
  })

  describe('common config', () => {
    it('should always use mysql type', () => {
      const environments = ['production', 'development', 'test', 'e2e'] as const

      environments.forEach((env) => {
        const config = TypeOrmDataSourceConfig.getConfig(env)
        expect(config.type).toBe('mysql')
      })
    })

    it('should always include entities path', () => {
      const environments = ['production', 'development', 'test', 'e2e'] as const

      environments.forEach((env) => {
        const config = TypeOrmDataSourceConfig.getConfig(env) as any
        expect(config.entities).toEqual(['src/adapters/typeorm/entities/*.ts'])
      })
    })
  })
})
