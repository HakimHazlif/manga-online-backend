import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateComicTypes({
  mysql,
  prisma,
  comicTypeMap
}: {
  mysql: Connection
  prisma: PrismaClient
  comicTypeMap: ModelMap
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.comictype.createMany(args),
    tableName: 'comictype',
    modelMap: comicTypeMap,
    fields: {
      id: {
        field: 'id'
      },

      label: {
        field: 'label'
      },

      created_at: {
        field: 'createdAt'
      },

      updated_at: {
        field: 'updatedAt'
      }
    }
  })
}
