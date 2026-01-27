import { Reaction } from '../entities/reaction.entity'
import { BaseService } from '../core/base.service'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'
import { IReaction } from '../types/entities/reaction.interface'

export class ReactionService extends BaseService<IReaction> {
  constructor(
    protected readonly reactionRepository: IBaseRepository<
      IReaction,
      RepositoryConfig
    >
  ) {
    super(reactionRepository, 'reaction')
  }
}
