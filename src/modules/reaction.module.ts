import { ormConfiguration } from '../config/db'
import { ReactionController } from '../controllers/reaction.controller'
import { ReactionService } from '../services/reaction.service'

const { service: reactionService, controller: reactionController } =
  ormConfiguration.createModule('Reaction', ReactionService, ReactionController)

export { reactionService, reactionController }
