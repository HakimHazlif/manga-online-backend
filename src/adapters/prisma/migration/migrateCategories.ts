import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateCategories({
  mysql,
  prisma,
  categoryMap
}: {
  mysql: Connection
  prisma: PrismaClient
  categoryMap: ModelMap
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.category.createMany(args),
    tableName: 'category',
    modelMap: categoryMap,
    fields: {
      id: {
        field: 'id'
      },

      name: {
        field: 'name'
      },

      slug: {
        field: 'slug'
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
