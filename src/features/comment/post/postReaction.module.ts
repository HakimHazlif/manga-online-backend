import { composer } from '../../../config/ormModule'
import { PostReactionController } from './postReaction.controller'
import { PostReactionService } from './postReaction.service'

const { service: postReactionService, controller: postReactionController } =
  composer.createModule(
    'PostReaction',
    PostReactionService,
    PostReactionController
  )

export { postReactionService, postReactionController }
