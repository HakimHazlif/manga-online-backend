import { Connection, RowDataPacket } from 'mysql2/promise'
import { PrismaClient } from '../../../../prisma/generated/prisma/client'
import { ModelMap } from './migrate'
import { migrateModel } from './common'

export async function migrateMangas({
  mysql,
  prisma,
  mangaMap,
  foreignKeys: { statusMap, comicTypeMap, userMap }
}: {
  mysql: Connection
  prisma: PrismaClient
  mangaMap: ModelMap
  foreignKeys: {
    statusMap: ModelMap
    comicTypeMap: ModelMap
    userMap: ModelMap
  }
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.manga.createMany(args),
    tableName: 'manga',
    modelMap: mangaMap,
    fields: {
      id: { field: 'id' },
      name: { field: 'name' },
      slug: { field: 'slug' },
      status_id: { field: 'statusId', foreignMap: statusMap },
      author: { field: 'author' },
      otherNames: { field: 'otherNames' },
      releaseDate: { field: 'releaseDate' },
      summary: { field: 'summary' },
      cover: { field: 'cover', transform: (v) => Boolean(v) },
      hot: { field: 'hot', transform: (v) => Boolean(v) },
      caution: { field: 'caution', transform: (v) => Boolean(v) },
      views: { field: 'views' },
      bulkStatus: { field: 'bulkStatus' },
      artist: { field: 'artist' },
      type_id: {
        field: 'typeId',
        foreignMap: comicTypeMap
      },
      user_id: {
        field: 'userId',
        foreignMap: userMap
      },
      created_at: { field: 'createdAt' },
      updated_at: { field: 'updatedAt' }
    }
  })
}
