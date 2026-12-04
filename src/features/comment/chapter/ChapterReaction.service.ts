import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { IChapterReaction } from './chapterReaction.interface'
import { ReactionService } from '../reaction/reaction.service'

export class ChapterReactionService extends ReactionService<'chapterReaction'> {
  constructor(
    protected readonly reactionRepository: IBaseRepository<IChapterReaction>
  ) {
    super(reactionRepository, 'chapterReaction')
  }
}
