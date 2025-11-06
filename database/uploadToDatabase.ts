import * as fs from 'fs/promises'
import { createConnection } from 'mysql2/promise'
import 'dotenv/config'

async function runSQLFiles() {
  const connection = await createConnection({
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database:
      process.env.NODE_ENV === 'e2e'
        ? process.env.TEST_MYSQL_DATABASE
        : process.env.MYSQL_DATABASE,
    multipleStatements: true
  })
  // id.sql, job.sql, reminders.sql, activations.sql, ad_placement.sql, failed_jobs.sql, menu_nodes.sql, menus.sql, options.sql, queues.sql

  //  bookmarks.sql, comments.sql, bookbase/item_ratings.sql, notif_settings.sql, notifications.sql, page_cms.sql, password_reminders.sql, permission_role.sql, permissions.sql, persistences.sql, placement.sql, posts.sql, role_users.sql.sql, roles.sql, throttle.sql, assigned_roles.sql

  const filesOrder = [
    'database/createsAndInserts/author.sql',
    'database/createsAndInserts/category.sql',
    'database/createsAndInserts/status.sql',
    'database/createsAndInserts/comictype.sql',
    'database/createsAndInserts/users.sql',
    'database/createsAndInserts/roles.sql',
    'database/createsAndInserts/permissions.sql',
    'database/createsAndInserts/permission_role.sql',
    'database/createsAndInserts/manga.sql',
    'database/createsAndInserts/posts.sql',
    'database/createsAndInserts/author_manga.sql',
    'database/createsAndInserts/category_manga.sql',
    'database/createsAndInserts/chapter.sql',
    'database/createsAndInserts/page.sql',
    'database/createsAndInserts/ratings.sql',
    'database/createsAndInserts/bookmarks.sql',
    'database/createsAndInserts/favorites.sql',
    'database/createsAndInserts/comment.sql',
    'database/createsAndInserts/reply.sql',
    'database/createsAndInserts/reaction.sql'
  ]

  // const triggers = [
  //   'database/triggers/manga_trigger.sql',
  //   'database/triggers/likes_trigger.sql',
  //   'database/triggers/chapter_trigger.sql'
  // ]

  try {
    await connection.beginTransaction()

    console.log('🔧 Disabling foreign key checks...')
    await connection.query('SET FOREIGN_KEY_CHECKS = 0')
    for (const filePath of filesOrder) {
      console.log(`🚀 Executing: ${filePath}`)
      const sql = await fs.readFile(filePath, 'utf8')
      await connection.query(sql)
      console.log(`✅ Success: ${filePath}`)
    }

    // // تنفيذ ملفات الـ triggers
    // for (const triggerFile of triggers) {
    //   console.log(`⚙️ Executing trigger: ${triggerFile}`)
    //   const sql = await fs.readFile(triggerFile, 'utf8')
    //   await connection.query(sql)
    //   console.log(`✅ Trigger created: ${triggerFile}`)
    // }

    await connection.query('SET FOREIGN_KEY_CHECKS = 1')
    console.log('🔧 Enabling foreign key checks...')
    await connection.commit()
    console.log('✅ Transaction committed')
  } catch (error) {
    await connection.rollback()
    console.error('❌ Transaction rolled back due to error:', error)
  } finally {
    await connection.end()
    console.log('🛑 MySQL connection closed.')
  }
}

runSQLFiles().catch(console.error)
