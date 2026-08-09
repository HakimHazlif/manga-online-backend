import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateBookmarks({
  mysql,
  prisma,
  foreignKeys: { userMap, mangaMap, chapterMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  foreignKeys: {
    userMap: ModelMap
    mangaMap: ModelMap
    chapterMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.bookmark.createMany(args),
    tableName: 'bookmarks',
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
        field: 'status',
        transform: (v) => {
          switch (v) {
            case 'reading':
              return 'Reading'
            case 'completed':
              return 'Completed'
            case 'on_hold':
              return 'OnHold'
            case 'planned':
              return 'Planned'
            default:
              return 'OnHold'
          }
        }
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
