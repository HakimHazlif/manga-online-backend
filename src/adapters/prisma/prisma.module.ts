import { PrismaManager, PrismaManagerOptions } from './prisma.manager'
import { EnvironmentNames } from '../../core/ports/environmentNames'
import { OrmModule } from '../../core/ports/OrmModule'
import { PrismaClient } from '../../../prisma/generated/prisma/client'
import { PrismaTransactionManager } from './prisma.transaction'
import { prismaSelectors } from './selectors/selectors'
import { TransactionManager } from '../../core/ports/transaction'

type Paramater = number | string | boolean | null | undefined | Paramater[]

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
  async sqlQuery(
    query: string,
    parameters: Paramater[] = []
  ): Promise<unknown> {
    const result = await this.manager
      .getClient()
      .$queryRawUnsafe(query, ...parameters)

    return this.normalizeRawResult(result)
  }

  /**
   * Recursively converts `bigint` and Prisma `Decimal` values to plain
   * `number`. `bigint` values beyond `Number.MAX_SAFE_INTEGER` fall back
   * to a string instead of a possibly-imprecise number — extremely
   * unlikely for typical COUNT results, but silent precision loss on a
   * real count would be a worse failure mode than an unexpected string.
   */
  private normalizeRawResult(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.normalizeRawResult(item))
    }

    if (typeof value === 'bigint') {
      const withinSafeRange =
        value <= BigInt(Number.MAX_SAFE_INTEGER) &&
        value >= BigInt(Number.MIN_SAFE_INTEGER)
      return withinSafeRange ? Number(value) : value.toString()
    }

    if (value !== null && typeof value === 'object') {
      if (value instanceof Date) return value

      if (this.isDecimalLike(value)) {
        return value.toNumber()
      }

      const normalized: Record<string, any> = {}
      for (const [key, val] of Object.entries(
        value as Record<string, unknown>
      )) {
        normalized[key] = this.normalizeRawResult(val)
      }
      return normalized
    }

    return value
  }

  /**
   * Type guard, not just a runtime check: after `typeof value === 'object'`
   * narrows to the bare `object` type, TypeScript has no basis to allow
   * `.toNumber()`/`.toFixed()` access — `object` guarantees nothing about
   * shape. This predicate narrows `value` to a minimal Decimal-like
   * interface so the call site is fully type-checked, rather than
   * reaching for `as any` at the point of use.
   */
  private isDecimalLike(
    value: object
  ): value is { toNumber(): number; toFixed(...args: any[]): string } {
    const candidate = value as Record<string, unknown>
    return (
      typeof candidate.toNumber === 'function' &&
      typeof candidate.toFixed === 'function'
    )
  }

  getTransactionManager(): TransactionManager {
    return new PrismaTransactionManager(this.manager, prismaSelectors)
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
