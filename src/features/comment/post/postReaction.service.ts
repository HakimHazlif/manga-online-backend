import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { IPostReaction } from './postReaction.interface'
import { ReactionService } from '../reaction/reaction.service'

export class PostReactionService extends ReactionService<'postReaction'> {
  constructor(
    protected readonly reactionRepository: IBaseRepository<IPostReaction>
  ) {
    super(reactionRepository, 'postReaction')
  }
}
