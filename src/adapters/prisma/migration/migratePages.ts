import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migratePages({
  mysql,
  prisma,
  pageMap,
  foreignKeys: { chapterMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  pageMap: ModelMap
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
    modelMap: pageMap,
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
