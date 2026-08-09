import { PrismaManager, PrismaManagerOptions } from './prisma.manager'
import { EnvironmentNames } from '../../core/ports/environmentNames'
import { OrmModule } from '../../core/ports/OrmModule'
import { PrismaClient } from '../../../prisma/generated/prisma/client'

/**
 * PrismaModule
 * -------------
 * Mirrors `TypeOrmModule.create(environment)` as used in
 * `src/config/ormModule.ts` and `ormModuleFactory.ts`. Implements the
 * real `OrmModule<DataSourceEquivalent>` port (ormModule.d.ts):
 *
 *   getDataSource(): DataSourceEquivalent
 *   sqlQuery(query: string, parameters?: any[]): Promise<any>
 *   close(): Promise<void>
 *
 * `ormModule` is injected directly into feature services via
 * `injectIntoService` (e.g. `ChapterService`'s constructor takes
 * `(repository, ormModule)`) for anything beyond what `IBaseRepository`
 * exposes.
 *
 * Wraps `PrismaManager` rather than replacing it: `PrismaManager` owns
 * the actual connection lifecycle (singleton client) as an internal
 * detail of the Prisma adapter layer; `PrismaModule` is the port-facing
 * surface handed out through the composer.
 */
export class PrismaModule implements OrmModule<PrismaClient> {
  private constructor(private readonly manager: PrismaManager) {}

  /**
   * Resolves the Prisma connection for the given environment and wraps
   * it in a `PrismaModule`. `PrismaManager` is a singleton, so this
   * reuses whatever instance already exists rather than opening a
   * second connection.
   *
   * NOTE: `environment` is accepted for signature parity with
   * `TypeOrmModule.create(environment)`, but nothing shared so far
   * indicates how per-environment config (e.g. a different
   * `DATABASE_URL` for test vs. production) is resolved — no `Config`
   * class contents have been shown. Currently `options` passes straight
   * through to `PrismaManager`; if per-environment connection strings
   * need to come from `Config`, that lookup belongs here.
   */
  static create(
    environment: EnvironmentNames,
    options?: PrismaManagerOptions
  ): PrismaModule {
    void environment // see NOTE above — currently unused
    const manager = PrismaManager.getInstance(options)
    return new PrismaModule(manager)
  }

  /**
   * Port method (required): returns the underlying Prisma client, the
   * "data source equivalent" for this ORM — same role
   * `TypeOrmModule.getDataSource()` plays for a TypeORM `DataSource`.
   */
  getDataSource(): PrismaClient {
    return this.manager.getClient()
  }

  /**
   * Port method (required): runs a raw SQL query. Prisma's parameterized
   * raw-query API is `$queryRawUnsafe(query, ...params)` — takes the
   * query string and a spread of positional parameters, which matches
   * this port's `(query, parameters?: any[])` shape directly.
   *
   * NOTE: `$queryRawUnsafe` does NOT auto-escape the query string itself
   * (only the parameter values are safely bound) — callers must never
   * interpolate untrusted input into `query` directly. This is a
   * property of the port's signature (a plain string), not something
   * this adapter can enforce further.
   */
  async sqlQuery(query: string, parameters: any[] = []): Promise<any> {
    return this.manager.getClient().$queryRawUnsafe(query, ...parameters)
  }

  /**
   * Port method (required): closes the connection. Delegates to
   * `PrismaManager.disconnect()`.
   */
  async close(): Promise<void> {
    await this.manager.disconnect()
  }

  /**
   * Not part of the `OrmModule` port, but useful for fail-fast startup
   * checks before the HTTP server starts accepting requests. Kept as an
   * extra method rather than folded into `getDataSource()`, since the
   * port doesn't define a connect step.
   */
  async connect(): Promise<void> {
    await this.manager.connect()
  }
}
