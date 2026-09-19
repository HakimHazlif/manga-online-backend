import { MangaReactionService } from './mangaReaction.service'
import { ReactionController } from '../reaction/reaction.controller'

export class MangaReactionController extends ReactionController<
  'mangaReaction',
  MangaReactionService
> {
  constructor(reactionService: MangaReactionService) {
    super(reactionService)
  }
}
