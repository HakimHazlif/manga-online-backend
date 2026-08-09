import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migratePermissions({
  mysql,
  prisma,
  permissionMap
}: {
  mysql: Connection
  prisma: PrismaClient
  permissionMap: ModelMap
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.permission.createMany(args),
    tableName: 'permissions',
    modelMap: permissionMap,
    fields: {
      id: {
        field: 'id'
      },

      name: {
        field: 'name'
      },

      display_name: {
        field: 'displayName'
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
