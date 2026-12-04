import './loadEnv' // MUST stay first: loads .env.e2e before Prisma reads DATABASE_URL
import { PrismaManager } from '../../adapters/prisma/prisma.manager'
import {
  assertConnectedToE2eDatabase,
  assertE2eEnvironment
} from './assertE2eDatabase'

/**
 * Empties the e2e database ONCE, when no tests remain:
 *
 *   npm run e2e:reset
 *
 * Unlike the old `resetDatabase()` it preserves NOTHING except Prisma's own
 * migration table: roles, permissions and the rest are seeded again by
 * `npm run e2e:seed`. It is NOT meant to be called from a test.
 */
const PRESERVED_TABLES = ['_prisma_migrations']

async function main() {
  assertE2eEnvironment()

  const manager = PrismaManager.getInstance()
  const client = manager.getClient()

  await assertConnectedToE2eDatabase(client)

  const tables = await client.$queryRawUnsafe<{ tablename: string }[]>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
  )

  const tableNames = tables
    .map((t) => t.tablename)
    .filter((name) => !PRESERVED_TABLES.includes(name))

  if (tableNames.length > 0) {
    await client.$executeRawUnsafe(
      `TRUNCATE TABLE ${tableNames.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE;`
    )
  }

  await manager.disconnect()
  console.log(`🧹 E2E database reset (${tableNames.length} tables emptied)`)
}

main().catch(async (error) => {
  console.error('❌ E2E reset failed')
  console.error(error)

  await PrismaManager.getInstance()
    .disconnect()
    .catch(() => undefined)

  process.exit(1)
})
