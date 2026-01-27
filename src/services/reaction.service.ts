import { Reaction } from '../entities/reaction.entity'
import { BaseService } from '../core/base.service'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'

export class ReactionService extends BaseService<Reaction> {
  constructor(
    protected readonly reactionRepository: IBaseRepository<
      Reaction,
      RepositoryConfig
    >
  ) {
    super(reactionRepository, 'reaction')
  }
}
