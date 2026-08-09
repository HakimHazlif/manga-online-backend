import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateStatus({
  mysql,
  prisma,
  statusMap
}: {
  mysql: Connection
  prisma: PrismaClient
  statusMap: ModelMap
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.status.createMany(args),
    tableName: 'status',
    modelMap: statusMap,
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
