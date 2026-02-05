import ormModule from '../../config/ormModule'
import { ReactionController } from './reaction.controller'
import { ReactionService } from './reaction.service'

const { service: reactionService, controller: reactionController } =
  ormModule.createModule('Reaction', ReactionService, ReactionController)

export { reactionService, reactionController }
