import { DataSource } from 'typeorm'
import 'dotenv/config'

const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT || '3306', 10),
  username: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  synchronize: process.env.NODE_ENV === 'development',
  logging: false,
  entities: [__dirname + '/entities/*.{ts}']
})

export default AppDataSource
