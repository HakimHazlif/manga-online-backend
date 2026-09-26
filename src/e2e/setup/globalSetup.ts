import { execSync } from 'child_process'
import * as dotenv from 'dotenv'
import * as path from 'path'
import { PrismaManager } from '../../adapters/prisma/prisma.manager'

/**
 * Runs ONCE, before any test file, in a process SEPARATE from the ones
 * that actually run tests — so this dotenv load only serves THIS
 * process (for running the migration command below). It does NOT make
 * DATABASE_URL available inside the actual test files; loadEnv.ts
 * handles that independently, in their process.
 */
export default async function globalSetup(): Promise<void> {
  dotenv.config({
    path: path.resolve(__dirname, '../../../.env.e2e'),
    override: true
  })

  if (!process.env.DATABASE_URL?.includes('e2e')) {
    // Cheap guardrail against accidentally migrating dev/prod — not
    // foolproof, but catches the most common mistake.
    throw new Error(
      'DATABASE_URL does not look like the e2e database (expected it to ' +
        'contain "e2e"). Refusing to run migrations — check .env.e2e.'
    )
  }

  execSync('npx prisma migrate deploy', {
    env: process.env,
    stdio: 'inherit'
  })

  const client = PrismaManager.getInstance().getClient()

  const baseRoles = [
    { name: 'Admin', slug: 'admin' },
    { name: 'User', slug: 'user' },
    { name: 'Guest', slug: 'guest' }
  ]

  for (const role of baseRoles) {
    await client.role.upsert({
      where: { name: role.name },
      update: {},
      create: role
    })
  }

  await PrismaManager.getInstance().disconnect()
}
