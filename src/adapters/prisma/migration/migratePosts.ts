import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migratePosts({
  mysql,
  prisma,
  postMap,
  foreignKeys: { userMap, mangaMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  postMap: ModelMap
  foreignKeys: {
    userMap: ModelMap
    mangaMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.post.create(args),
    tableName: 'posts',
    modelMap: postMap,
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
