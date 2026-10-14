import { execSync } from 'child_process'
import * as dotenv from 'dotenv'
import * as path from 'path'
import { PrismaManager } from '../../adapters/prisma/prisma.manager'
import {
  assertConnectedToE2eDatabase,
  assertE2eEnvironment
} from './assertE2eDatabase'

/**
 * Runs ONCE, before any test file, in a process SEPARATE from the ones
 * that actually run tests — so this dotenv load only serves THIS
 * process (for running the migration command below). It does NOT make
 * DATABASE_URL available inside the actual test files; loadEnv.ts
 * handles that independently, in their process.
 */
// TODO: remove this file after everything is working well

export default async function globalSetup(): Promise<void> {
  dotenv.config({
    path: path.resolve(__dirname, '../../../.env.e2e'),
    override: true
  })

  assertE2eEnvironment()

  const client = PrismaManager.getInstance().getClient()
  await assertConnectedToE2eDatabase(client)

  execSync('npx prisma migrate deploy', {
    env: process.env,
    stdio: 'inherit'
  })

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
