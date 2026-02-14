import { DataSource, EntityManager } from 'typeorm'
import { TransactionManager } from '../../core/ports/transactionManger'
import { RepoRegistry } from '../../core/ports/RepoRegistry'

export class TypeOrmTransactionManager implements TransactionManager {
  private currentEntityManager: EntityManager | null = null

  constructor(
    private dataSource: DataSource,
    private createRepoRegistry: (em: EntityManager) => RepoRegistry
  ) {}

  async runInTransaction<T>(
    work: (transactionRepos: RepoRegistry) => Promise<T>
  ): Promise<T> {
    return this.dataSource.transaction(async (entityManager) => {
      // Store the current entity manager for nested calls
      const previousEM = this.currentEntityManager
      this.currentEntityManager = entityManager

      try {
        // Create transactional repositories using this entity manager
        const transactionalRepo = this.createRepoRegistry(entityManager)

        // Execute the work
        const result = await work(transactionalRepo)

        return result
      } finally {
        // Restore previous entity manager
        this.currentEntityManager = previousEM
      }
    })
  }

  // getTransactionContext(): DataSource | null {
  //   return this.currentEntityManager ? this.dataSource : null
  // }

  // isInTransaction(): boolean {
  //   return this.currentEntityManager !== null
  // }

  // getCurrentEntityManger(): EntityManager | null {
  //   return this.currentEntityManager
  // }
}
