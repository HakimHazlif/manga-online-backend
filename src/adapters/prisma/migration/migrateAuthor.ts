import { ModelMap } from './migrate'
import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { migrateModel } from './common'

export async function migrateAuthors({
  mysql,
  prisma,
  authorMap
}: {
  mysql: Connection
  prisma: PrismaClient
  authorMap: ModelMap
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.author.createMany(args),
    modelMap: authorMap,
    tableName: 'author',
    fields: {
      id: { field: 'id' },
      name: { field: 'name' },
      created_at: { field: 'createdAt' },
      updated_at: { field: 'updatedAt' }
    }
  })
}
