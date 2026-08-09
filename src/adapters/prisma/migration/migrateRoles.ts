import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateRoles({
  mysql,
  prisma,
  roleMap
}: {
  mysql: Connection
  prisma: PrismaClient
  roleMap: ModelMap
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.role.createMany(args),
    tableName: 'roles',
    modelMap: roleMap,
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
