import { DataSource } from 'typeorm'
import { OrmModuleFactory } from '../core/factory/ormModuleFactory'
import { Config } from './config'

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT || '3306', 10),
  username: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  synchronize: true,
  logging: false,
  entities: ['src/entities/*.ts']
})

const environment = Config.getInstance().nodeEnv as
  | 'production'
  | 'development'
  | 'test'
  | 'e2e'

console.log('Current environment:', environment)

const ormModule = OrmModuleFactory.getModule('TypeORM', environment)

export default ormModule
