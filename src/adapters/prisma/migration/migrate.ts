import mysql, { Connection } from 'mysql2/promise'
import 'dotenv/config'
import { prisma } from '../prisma'
import { migrateAuthors } from './migrateAuthor'
import { migrateMangas } from './migrateManga'
import { migrateAuthorMangas } from './migrateAuthorManga'
import { migrateStatus } from './migrateStatus'
import { migrateComicTypes } from './migrateComicType'
import { migrateUsers } from './migrateUsers'
import { migrateRoles } from './migrateRoles'
import { migratePermissions } from './migratePermissions'
import { migratePermissionRoles } from './migratePermissionRoles'
import { migrateBookmarks } from './migrateBookmarks'
import { migrateChapters } from './migrateChapter'
import { migratePages } from './migratePages'
import { migrateCategoryMangas } from './migrateCategoryManga'
import { migrateCategories } from './migrateCategories'
import { migratePosts } from './migratePosts'
import { migrateRatings } from './migrateRatings'

export type ModelMap = Map<number, string>

async function initializeDB(): Promise<Connection> {
  return await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT || '3306', 10),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE
  })
}

export const mapsRegistry: Record<string, ModelMap> = [
  'userMap',
  'authorMap',
  'mangaMap',
  'chapterMap',
  'pageMap',
  'categoryMap',
  'bookmarkMap',
  'comicTypeMap',
  'statusMap',
  'permissionMap',
  'roleMap',
  'permissionRoleMap',
  'postMap',
  'ratingMap'
].reduce(
  (maps, key) => ({
    ...maps,
    [key]: new Map<number, string>()
  }),
  {}
)

async function migrate() {
  try {
    const {
      userMap,
      authorMap,
      mangaMap,
      chapterMap,
      pageMap,
      categoryMap,
      bookmarkMap,
      comicTypeMap,
      statusMap,
      permissionMap,
      roleMap,
      permissionRoleMap,
      postMap,
      ratingMap
    } = mapsRegistry
    const mysqlDB: Connection = await initializeDB()

    const args = { mysql: mysqlDB, prisma }

    try {
      await migrateAuthors({
        ...args,
        authorMap
      })

      await migrateStatus({
        ...args,
        statusMap
      })

      await migrateComicTypes({
        ...args,
        comicTypeMap
      })

      await migrateCategories({
        ...args,
        categoryMap
      })

      await migratePermissions({
        ...args,
        permissionMap
      })

      await migrateRoles({
        ...args,
        roleMap
      })

      await migratePermissionRoles({
        ...args,
        permissionRoleMap,
        foreignKeys: { roleMap, permissionMap }
      })

      await migrateUsers({
        ...args,
        userMap,
        foreignKeys: { roleMap }
      })

      await migrateMangas({
        ...args,
        mangaMap,
        foreignKeys: { statusMap, comicTypeMap, userMap }
      })

      await migrateAuthorMangas({
        ...args,
        foreignKeys: { mangaMap, authorMap }
      })

      await migrateCategoryMangas({
        ...args,
        foreignKeys: { mangaMap, categoryMap }
      })

      await migratePosts({
        ...args,
        postMap,
        foreignKeys: { userMap, mangaMap }
      })

      await migrateChapters({
        ...args,
        chapterMap,
        foreignKeys: { mangaMap, userMap }
      })

      await migratePages({
        ...args,
        pageMap,
        foreignKeys: { chapterMap }
      })

      await migrateRatings({
        ...args,
        ratingMap,
        foreignKeys: { userMap, mangaMap }
      })

      await migrateBookmarks({
        ...args,
        bookmarkMap,
        foreignKeys: { mangaMap, userMap, chapterMap }
      })

      console.log('Migration completed')
    } catch (err) {
      throw new Error(err as unknown as string | undefined)
    } finally {
      await prisma.$disconnect()

      await mysqlDB.end()
    }
  } catch (error) {
    console.log(error)
  }
}

migrate()
