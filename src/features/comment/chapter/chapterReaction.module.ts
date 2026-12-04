import { composer } from '../../../config/ormModule'
import { ChapterReactionController } from './chapterReaction.controller'
import { ChapterReactionService } from './ChapterReaction.service'

const {
  service: chapterReactionService,
  controller: chapterReactionController
} = composer.createModule(
  'ChapterReaction',
  ChapterReactionService,
  ChapterReactionController
)

export { chapterReactionService, chapterReactionController }
