import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migratePosts({
  mysql,
  prisma,
  foreignKeys: { userMap, mangaMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  foreignKeys: {
    userMap: ModelMap
    mangaMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.post.createMany(args),
    tableName: 'posts',
    fields: {
      id: {
        field: 'id'
      },

      user_id: {
        field: 'userId',
        foreignMap: userMap
      },

      title: {
        field: 'title'
      },

      status: {
        field: 'status'
      },

      content: {
        field: 'content'
      },

      manga_id: {
        field: 'mangaId',
        foreignMap: mangaMap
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
