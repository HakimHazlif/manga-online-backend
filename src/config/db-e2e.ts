import { DataSource } from 'typeorm'
import 'dotenv/config'

const TestDataSource = new DataSource({
  type: 'mysql',
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT || '3306', 10),
  username: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: 'manga_online_e2e',
  synchronize: false,
  dropSchema: false,
  entities: ['src/entities/*.ts']
})

export default TestDataSource
