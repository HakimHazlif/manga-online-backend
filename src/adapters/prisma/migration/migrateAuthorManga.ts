import { Connection } from 'mysql2/promise'
import { migrateModel } from './common'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'

export async function migrateAuthorMangas({
  mysql,
  prisma,
  foreignKeys: { authorMap, mangaMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  foreignKeys: { mangaMap: ModelMap; authorMap: ModelMap }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.authorManga.createMany(args),
    tableName: 'author_manga',
    fields: {
      manga_id: {
        field: 'mangaId',
        foreignMap: mangaMap
      },
      author_id: {
        field: 'authorId',
        foreignMap: authorMap
      },
      type: {
        field: 'type',
        transform: (v) => (v === '1' ? 'Author' : 'Artist')
      }
    }
  })
}
