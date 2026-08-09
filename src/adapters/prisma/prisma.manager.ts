import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../../prisma/generated/prisma/client'

/**
 * PrismaManager
 * --------------
 * Mirrors the role `TypeOrmDataSourceManager` plays for TypeORM (see
 * repository-layer.md: `TypeOrmDataSourceManager.getInstance().getDataSource()`).
 * Its job is purely lifecycle/connection management for the underlying
 * ORM client — nothing query-related lives here. `PrismaRepositoryAdapter`
 * will call `getClient()` and pull the relevant model delegate off it
 * (e.g. `manager.getClient().chapter.findMany(...)`), the same way the
 * TypeORM adapter calls `dataSource.getRepository(entity)`.
 *
 * Singleton by design: PrismaClient manages its own internal connection
 * pool, and Prisma's own docs recommend instantiating it once per
 * process rather than per-repository — creating multiple clients risks
 * exhausting database connections, especially in serverless/hot-reload
 * environments.
 *
 * Uses the driver-adapter pattern (`@prisma/adapter-pg`) rather than the
 * classic `datasourceUrl` constructor option, per the project's Prisma
 * setup — this requires `driverAdapters` in the schema's generator
 * `previewFeatures` and the `pg` package installed alongside
 * `@prisma/adapter-pg`.
 */
export class PrismaManager {
  private static instance: PrismaManager | undefined
  private readonly client: PrismaClient
  private connected = false

  private constructor(options?: PrismaManagerOptions) {
    const connectionString =
      options?.connectionString ?? process.env.DATABASE_URL

    if (!connectionString) {
      throw new Error(
        'PrismaManager: no connection string provided and DATABASE_URL is not set.'
      )
    }

    const adapter = new PrismaPg({ connectionString })

    this.client = new PrismaClient({
      adapter,
      log: options?.log ?? ['error', 'warn']
    })
  }

  /**
   * Returns the shared PrismaManager instance, creating it on first call.
   * `options` are only applied the first time the instance is created —
   * subsequent calls reuse the existing instance regardless of args
   * passed, same convention as `TypeOrmDataSourceManager.getInstance()`.
   */
  static getInstance(options?: PrismaManagerOptions): PrismaManager {
    if (!PrismaManager.instance) {
      PrismaManager.instance = new PrismaManager(options)
    }
    return PrismaManager.instance
  }

  /**
   * Returns the underlying PrismaClient, used by repository adapters to
   * access model delegates (e.g. `getClient().manga`, `getClient().chapter`).
   */
  getClient(): PrismaClient {
    return this.client
  }

  /**
   * Establishes the database connection explicitly. Not strictly required —
   * PrismaClient lazily connects on first query — but useful for
   * fail-fast startup checks (e.g. verifying DB connectivity before the
   * HTTP server starts accepting requests).
   */
  async connect(): Promise<void> {
    if (this.connected) return
    await this.client.$connect()
    this.connected = true
  }

  /**
   * Gracefully closes the connection pool. Should be called on process
   * shutdown (SIGTERM/SIGINT handlers) to avoid leaving open connections.
   */
  async disconnect(): Promise<void> {
    if (!this.connected) return
    await this.client.$disconnect()
    this.connected = false
  }

  /**
   * Test-only escape hatch: clears the singleton so a fresh instance
   * (e.g. pointed at a test database) can be created. Not intended for
   * use in application runtime code.
   */
  static resetInstance(): void {
    PrismaManager.instance = undefined
  }
}

export interface PrismaManagerOptions {
  /** Overrides `DATABASE_URL` env var — useful for tests / multi-tenant setups. */
  connectionString?: string
  /** Prisma log levels to enable. Defaults to ['error', 'warn']. */
  log?: ('query' | 'info' | 'warn' | 'error')[]
}
