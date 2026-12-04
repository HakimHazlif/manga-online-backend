import * as dotenv from 'dotenv'
import * as path from 'path'

/**
 * Runs in the SAME process/module-registry as the test file that
 * triggered it, BEFORE that file's own imports resolve. This is what
 * makes process.env.DATABASE_URL correct by the time the test file's
 * `import { app } from '../../app'` (or similar) pulls in
 * config/ormModule.ts, which constructs PrismaManager as a module-level
 * side effect on first import.
 *
 * NOTE: this is a SEPARATE dotenv load from globalSetup.ts's — they run
 * in different processes, env vars don't cross that boundary. Both need
 * to load .env.e2e independently, doing different jobs.
 */
dotenv.config({
  path: path.resolve(__dirname, '../../../.env.e2e'),
  override: true
})
