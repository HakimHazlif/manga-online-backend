import { DataSource } from 'typeorm'
import 'dotenv/config'
import { OrmModuleFactory } from './ormModuleFactort'

const AppDataSource = new DataSource({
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

const ormConfiguration = OrmModuleFactory.getModule('TypeORM')

export { AppDataSource, ormConfiguration }
