import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateChapters({
  mysql,
  prisma,
  chapterMap,
  foreignKeys: { mangaMap, userMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  chapterMap: ModelMap
  foreignKeys: {
    mangaMap: ModelMap
    userMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.chapter.createMany(args),
    tableName: 'chapter',
    modelMap: chapterMap,
    fields: {
      id: {
        field: 'id'
      },

      slug: {
        field: 'slug'
      },

      name: {
        field: 'name'
      },

      number: {
        field: 'number',
        transform: (v) => (isNaN(Number(v)) ? 0 : Number(v))
      },

      volume: {
        field: 'volume'
      },

      views: {
        field: 'views'
      },

      manga_id: {
        field: 'mangaId',
        foreignMap: mangaMap
      },

      user_id: {
        field: 'userId',
        foreignMap: userMap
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
