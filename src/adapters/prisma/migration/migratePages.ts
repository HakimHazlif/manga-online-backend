import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migratePages({
  mysql,
  prisma,
  foreignKeys: { chapterMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  foreignKeys: {
    chapterMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.page.createMany(args),
    tableName: 'page',
    fields: {
      id: {
        field: 'id'
      },

      image: {
        field: 'image'
      },

      slug: {
        field: 'slug',
        transform: (v) => String(v)
      },

      external: {
        field: 'external',
        transform: (v) => Boolean(v)
      },

      chapter_id: {
        field: 'chapterId',
        foreignMap: chapterMap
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
