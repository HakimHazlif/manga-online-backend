import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { IMangaReaction } from './mangaReaction.interface'
import { ReactionService } from '../reaction/reaction.service'

export class MangaReactionService extends ReactionService<'mangaReaction'> {
  constructor(
    protected readonly reactionRepository: IBaseRepository<IMangaReaction>
  ) {
    super(reactionRepository, 'mangaReaction')
  }
}
