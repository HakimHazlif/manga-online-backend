import { LiteralObject } from '../../core/ports/args'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import {
  TransactionContext,
  TransactionManager
} from '../../core/ports/transaction'
import { TypeOrmRepositoryAdapter } from './typeormRepositoryAdapter'

export class PrismaTransactionManager implements TransactionManager {
  async run<T>(work: (ctx: TransactionContext) => Promise<T>): Promise<T> {
    const ctx: TransactionContext = {
      getRepository: <TEntity>(
        entityName: string
      ): IBaseRepository<TEntity> => {
        return new TypeOrmRepositoryAdapter<LiteralObject>(
          entityName,
          Symbol(entityName)
        ) as unknown as IBaseRepository<TEntity>
      }
    }

    return work(ctx)
  }
}
