import { RepoRegistry } from './RepoRegistry'

export interface TransactionContext {
  /**
   * Returns a repository scoped to this transaction — reads and writes
   * through it participate in the same commit/rollback as everything
   * else done via this context.
   *
   * @param entityName - identifies which entity's repository to get.
   *   NOTE: for the Prisma adapter specifically, this is the literal
   *   camelCase Prisma model name (e.g. 'chapter'), NOT the
   *   `RepoRegistry` PascalCase key (e.g. 'Chapter') used by
   *   `composer.createModule(...)` elsewhere — see chat for why. Confirm
   *   this convention matches (or diverges from) whatever `TypeOrmTransactionManager`
   *   ends up using, once that's built.
   */
  getRepository<TEntity>(entityName: string): IBaseRepository<TEntity>
}

export interface TransactionRunOptions {
  maxWait?: number
  timeout?: number
}

export interface TransactionManager {
  /**
   * Runs `work` inside a single transaction. Commits if `work` resolves,
   * rolls back if it throws (the rejection propagates to the caller
   * either way). Returns whatever `work` returns.
   */
  run<T>(
    work: (
      ctx: TransactionContext,
      options?: TransactionRunOptions
    ) => Promise<T>
  ): Promise<T>
}
