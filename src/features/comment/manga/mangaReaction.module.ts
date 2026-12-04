import { composer } from '../../../config/ormModule'
import { MangaReactionController } from './mangaReaction.controller'
import { MangaReactionService } from './mangaReaction.service'

const { service: mangaReactionService, controller: mangaReactionController } =
  composer.createModule(
    'MangaReaction',
    MangaReactionService,
    MangaReactionController
  )

export { mangaReactionService, mangaReactionController }
