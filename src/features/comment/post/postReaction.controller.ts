import { PostReactionService } from './postReaction.service'
import { ReactionController } from '../reaction/reaction.controller'

export class PostReactionController extends ReactionController<
  'postReaction',
  PostReactionService
> {
  constructor(reactionService: PostReactionService) {
    super(reactionService)
  }
}
