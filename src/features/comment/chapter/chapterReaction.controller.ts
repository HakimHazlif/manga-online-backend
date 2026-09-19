import { ChapterReactionService } from './ChapterReaction.service'
import { MangaReactionService } from '../manga/mangaReaction.service'
import { ReactionController } from '../reaction/reaction.controller'

export class ChapterReactionController extends ReactionController<
  'mangaReaction',
  ChapterReactionService
> {
  constructor(reactionService: ChapterReactionService) {
    super(reactionService)
  }
}
