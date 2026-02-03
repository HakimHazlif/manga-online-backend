import { ormConfiguration } from '../../config/db'
import { ReactionController } from './reaction.controller'
import { ReactionService } from './reaction.service'

const { service: reactionService, controller: reactionController } =
  ormConfiguration.createModule('Reaction', ReactionService, ReactionController)

export { reactionService, reactionController }
