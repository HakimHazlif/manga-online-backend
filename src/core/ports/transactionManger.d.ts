import { RepoRegistry } from './RepoRegistry'

export interface TransactionManager {
  runInTransaction<T>(
    work: (transactionRepos: RepoRegistry) => Promise<T>
  ): Promise<T>

  // getTransactionContext(): TDataSource | null

  // isInTransaction(): boolean
}
