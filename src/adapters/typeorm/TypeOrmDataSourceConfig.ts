import { DataSourceOptions } from 'typeorm'

export class TypeOrmDataSourceConfig {
  // rename it to TypeOrmDataSourceConfig
  static getProductionConfig(): DataSourceOptions {
    return {
      type: 'mysql',
      host: process.env.MYSQL_HOST || 'localhost',
      port: parseInt(process.env.MYSQL_PORT || '3306', 10),
      username: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE,
      synchronize: true,
      logging: false,
      entities: ['src/entities/*.ts']
    }
  }

  static getTestConfig(): DataSourceOptions {
    return {
      type: 'mysql',
      host: process.env.MYSQL_HOST || 'localhost',
      port: parseInt(process.env.MYSQL_PORT || '3306', 10),
      username: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: 'manga_online_e2e',
      synchronize: false,
      dropSchema: false,
      entities: ['src/entities/*.ts']
    }
  }

  static getConfig(
    environment: 'production' | 'test' | 'e2e'
  ): DataSourceOptions {
    switch (environment) {
      case 'test':
      case 'e2e':
        return this.getTestConfig()
      case 'production':
      default:
        return this.getProductionConfig()
    }
  }
}
