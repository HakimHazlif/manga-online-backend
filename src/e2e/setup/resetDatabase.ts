import { cacheService } from '../../config/cache'
import { ormModule } from '../../config/ormModule'
import {
  assertConnectedToE2eDatabase,
  assertE2eEnvironment
} from './assertE2eDatabase'

/**
 * Truncates every table in the public schema and restarts identity
 * sequences — call from a `beforeEach`/`afterEach` in actual test files
 * for a clean slate against the shared e2e database.
 *
 * Table list is discovered at RUNTIME via pg_tables rather than
 * hardcoded — your actual registry keys (Manga/Chapter/MangaComment/
 * ChapterCommentImage/etc.) are numerous enough, and evolve often
 * enough, that a hardcoded list here would likely drift out of sync
 * almost immediately. This trades a small per-call query for never
 * needing to remember to update a list by hand.
 *
 * SAFETY: before truncating anything it verifies, through
 * assertE2eEnvironment() and assertConnectedToE2eDatabase(), that it is
 * really connected to the e2e database. A wrong .env.e2e must never be
 * able to empty a development or production database.
 */

// TODO: delete this file after everything is working well

const PRESERVED_TABLES = [
  'roles',
  'permissions',
  'permission_role',
  '_prisma_migrations'
]

export async function resetDatabase(): Promise<void> {
  assertE2eEnvironment()

  const client = ormModule.getDataSource()

  await assertConnectedToE2eDatabase(client)

  await cacheService.flush()

  const tables = await client.$queryRawUnsafe<{ tablename: string }[]>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
  )

  const tableNames = tables
    .map((t) => t.tablename)
    .filter((name) => !PRESERVED_TABLES.includes(name))

  if (tableNames.length === 0) return

  await client.$executeRawUnsafe(
    `TRUNCATE TABLE ${tableNames.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE;`
  )
}
