import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateUsers({
  mysql,
  prisma,
  userMap,
  foreignKeys: { roleMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  userMap: ModelMap
  foreignKeys: {
    roleMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) =>
      prisma.user.create({
        data: {
          ...args.data,
          // Convert MySQL TINYINT(1) (0 or 1) to boolean
          notify: Boolean(args.data.notify),
          isVerified: Boolean(args.data.isVerified)
        }
      }),
    tableName: 'users',
    modelMap: userMap,
    fields: {
      id: {
        field: 'id'
      },

      provider_id: {
        field: 'providerId'
      },

      auth_provider: {
        field: 'authProvider'
      },

      username: {
        field: 'username'
      },

      email: {
        field: 'email'
      },

      password: {
        field: 'password'
      },

      bio: {
        field: 'bio'
      },

      avatar: {
        field: 'avatar'
      },

      theme: {
        field: 'theme'
      },

      notify: {
        field: 'notify'
      },

      role_id: {
        field: 'roleId',
        foreignMap: roleMap
      },

      status: {
        field: 'status'
      },

      refresh_token: {
        field: 'refreshToken'
      },

      is_verified: {
        field: 'isVerified'
      },

      created_at: {
        field: 'createdAt'
      },

      updated_at: {
        field: 'updatedAt'
      },

      last_login: {
        field: 'lastLogin'
      },

      password_reset_token: {
        field: 'passwordResetToken'
      },

      password_reset_expires: {
        field: 'passwordResetExpires'
      },

      password_changed_at: {
        field: 'passwordChangedAt'
      }
    }
  })
}
