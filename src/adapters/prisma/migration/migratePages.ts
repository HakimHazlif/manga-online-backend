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
    create: (args) =>
      prisma.page.create({
        data: {
          ...args.data,
          // Convert MySQL TINYINT(1) (0 or 1) to boolean
          external: Boolean(args.data.external)
        }
      }),
    tableName: 'page',
    fields: {
      id: {
        field: 'id'
      },

      image: {
        field: 'image'
      },

      slug: {
        field: 'slug'
      },

      external: {
        field: 'external'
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
