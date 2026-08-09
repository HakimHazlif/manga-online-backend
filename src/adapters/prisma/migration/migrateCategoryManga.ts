import { Connection } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateCategoryMangas({
  mysql,
  prisma,
  foreignKeys: { mangaMap, categoryMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  foreignKeys: {
    mangaMap: ModelMap
    categoryMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.categoryManga.createMany(args),
    tableName: 'category_manga',
    modelMap: new Map(),
    fields: {
      manga_id: {
        field: 'mangaId',
        foreignMap: mangaMap
      },

      category_id: {
        field: 'categoryId',
        foreignMap: categoryMap
      }
    }
  })
}
