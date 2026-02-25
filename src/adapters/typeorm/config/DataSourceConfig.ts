import { DataSourceOptions } from 'typeorm'
import { EnvironmentNames } from '../../../core/ports/environmentNames'

export class TypeOrmDataSourceConfig {
  private static get baseConfig(): DataSourceOptions {
    return {
      type: 'mysql',
      host: process.env.MYSQL_HOST || 'localhost',
      port: parseInt(process.env.MYSQL_PORT || '3306', 10),
      username: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE,
      synchronize: true,
      logging: false,
      entities: ['src/adapters/typeorm/entities/*.ts']
    }
  }

  private static get getProductionConfig(): DataSourceOptions {
    return { ...this.baseConfig, synchronize: false }
  }

  private static get getDevelopmentConfig(): DataSourceOptions {
    return {
      ...this.baseConfig
    }
  }

  private static get getTestConfig(): DataSourceOptions {
    return {
      type: 'mysql',
      host: process.env.MYSQL_HOST || 'localhost',
      port: parseInt(process.env.MYSQL_PORT || '3306', 10),
      username: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: 'manga_online_e2e',
      synchronize: false,
      dropSchema: false,
      entities: ['src/adapters/typeorm/entities/*.ts']
    }
  }

  static getConfig(environment: EnvironmentNames): DataSourceOptions {
    switch (environment) {
      case 'test':
      case 'e2e':
        return this.getTestConfig
      case 'development':
        return this.getDevelopmentConfig
      case 'production':
      default:
        return this.getProductionConfig
    }
  }
}
