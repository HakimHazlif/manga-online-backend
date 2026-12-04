import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'
import { enumTransform } from './enumTransform'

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
  const status = enumTransform(
    {
      reading: 'Reading',
      completed: 'Completed',
      on_hold: 'OnHold',
      planned: 'Planned'
    },
    'OnHold',
    'bookmarks.status'
  )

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
        transform: status.transform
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
