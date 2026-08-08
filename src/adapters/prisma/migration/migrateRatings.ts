import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateRatings({
  mysql,
  prisma,
  ratingMap,
  foreignKeys: { userMap, mangaMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  ratingMap?: ModelMap
  foreignKeys: {
    userMap: ModelMap
    mangaMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.rating.create(args),
    tableName: 'ratings',
    modelMap: ratingMap,
    fields: {
      id: {
        field: 'id'
      },

      score: {
        field: 'score'
      },

      user_id: {
        field: 'userId',
        foreignMap: userMap
      },

      manga_id: {
        field: 'mangaId',
        foreignMap: mangaMap
      },

      ip_address: {
        field: 'ipAddress'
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
