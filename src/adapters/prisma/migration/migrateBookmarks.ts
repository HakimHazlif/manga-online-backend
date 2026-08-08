import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateBookmarks({
  mysql,
  prisma,
  bookmarkMap,
  foreignKeys: { userMap, mangaMap, chapterMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  bookmarkMap: ModelMap
  foreignKeys: {
    userMap: ModelMap
    mangaMap: ModelMap
    chapterMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.bookmark.create(args),
    tableName: 'bookmarks',
    modelMap: bookmarkMap,
    fields: {
      id: {
        field: 'id'
      },

      user_id: {
        field: 'userId',
        foreignMap: userMap
      },

      manga_id: {
        field: 'mangaId',
        foreignMap: mangaMap
      },

      chapter_id: {
        field: 'chapterId',
        foreignMap: chapterMap
      },

      status: {
        field: 'status'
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
