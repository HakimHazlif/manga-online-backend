import * as fs from 'fs/promises'
import { createConnection, Connection, RowDataPacket } from 'mysql2/promise'
import 'dotenv/config'

// Run with --clean to drop every table of the database before seeding:
//   npm run seed:mysql -- --clean
const CLEAN = process.argv.includes('--clean')

const filesOrder = [
  'author.sql',
  'category.sql',
  'status.sql',
  'comictype.sql',
  'roles.sql',
  'permissions.sql',
  'permission_role.sql',
  'users.sql',
  'manga.sql',
  'posts.sql',
  'author_manga.sql',
  'category_manga.sql',
  'chapter.sql',
  'page.sql',
  'ratings.sql',
  'bookmarks.sql',
  'favorites.sql',
  'comment.sql',
  'reaction.sql'
].map((r) => `database/createsAndInserts/${r}`)

async function dropAllTables(connection: Connection, database: string) {
  const [tables] = await connection.query<RowDataPacket[]>(
    `SELECT table_name AS name
     FROM information_schema.tables
     WHERE table_schema = ? AND table_type = 'BASE TABLE'`,
    [database]
  )

  for (const { name } of tables) {
    await connection.query(`DROP TABLE IF EXISTS \`${name}\``)
  }
}

async function runSQLFiles(): Promise<void> {
  const database = process.env.MYSQL_DATABASE

  if (!database) throw new Error('MYSQL_DATABASE is not set')

  const connection = await createConnection({
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database,
    multipleStatements: true
  })

  // NOTE: no transaction on purpose. The SQL files contain DDL statements
  // (CREATE TABLE, ...), which MySQL commits implicitly, so a transaction
  // could not undo them anyway. If a run fails, use --clean to start over.
  try {
    console.log('🔧 Disabling foreign key checks...')
    await connection.query('SET FOREIGN_KEY_CHECKS = 0')

    if (CLEAN) {
      console.log(`🧹 Dropping every table in "${database}"...`)
      await dropAllTables(connection, database)
    }

    for (const filePath of filesOrder) {
      console.log(`🚀 Executing: ${filePath}`)
      const sql = await fs.readFile(filePath, 'utf8')
      await connection.query(sql)
      console.log(`✅ Success: ${filePath}`)
    }

    console.log('✅ All files executed')
  } catch (error) {
    console.error(
      `❌ Seeding failed. "${database}" may be partially populated: run again with --clean to start from an empty database.`
    )
    console.error(error)
    process.exitCode = 1
  } finally {
    console.log('🔧 Enabling foreign key checks...')
    await connection.query('SET FOREIGN_KEY_CHECKS = 1').catch(() => undefined)
    await connection.end()
    console.log('🛑 MySQL connection closed.')
  }
}

runSQLFiles().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
