import { DataSource } from 'typeorm'
import 'dotenv/config'
import { OrmModuleRefactor } from './ormModuleRefactor.class'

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

const ormConfiguration = new OrmModuleRefactor().getModule('TypeORM')

// export class TypeOrmInfrastructure {
//   public readonly dataSource = new DataSource({
//     type: 'mysql',
//     host: process.env.MYSQL_HOST || 'localhost',
//     port: parseInt(process.env.MYSQL_PORT || '3306', 10),
//     username: process.env.MYSQL_USER,
//     password: process.env.MYSQL_PASSWORD,
//     database: process.env.MYSQL_DATABASE,
//     synchronize: true,
//     logging: false,
//     entities: ['src/entities/*.ts']
//   })
// }

export { AppDataSource, ormConfiguration }
