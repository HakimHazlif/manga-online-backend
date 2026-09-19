import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { BaseService } from '../../../core/services/base.service'
import { IReaction } from './reaction.interface'

export class ReactionService extends BaseService<IReaction> {
  constructor(
    protected readonly reactionRepository: IBaseRepository<IReaction>
  ) {
    super(reactionRepository, 'reaction')
  }
}
