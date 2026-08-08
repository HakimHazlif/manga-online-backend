import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migratePermissionRoles({
  mysql,
  prisma,
  permissionRoleMap,
  foreignKeys: { permissionMap, roleMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  permissionRoleMap?: ModelMap
  foreignKeys: {
    permissionMap: ModelMap
    roleMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.permissionRole.create(args),
    tableName: 'permission_role',
    modelMap: permissionRoleMap,
    fields: {
      id: {
        field: 'id'
      },

      permission_id: {
        field: 'permissionId',
        foreignMap: permissionMap
      },

      role_id: {
        field: 'roleId',
        foreignMap: roleMap
      }
    }
  })
}
