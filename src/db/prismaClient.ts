import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '../generated/prisma'
import dotenv from 'dotenv/config'

const adapter = new PrismaMariaDb({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT),
  connectionLimit: 10
})

const prisma = new PrismaClient({ adapter })

export default prisma
