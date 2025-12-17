import { BaseController } from '../core/base.controller'
import { Reaction } from '../entities/reaction.entity'
import { ReactionService } from '../services/reaction.service'

export class ReactionController extends BaseController<
  Reaction,
  ReactionService
> {
  constructor(reactionService: ReactionService) {
    super(reactionService)
  }
}
