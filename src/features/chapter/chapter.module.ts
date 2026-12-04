import { viewCounter } from '../../config/cache'
import { composer } from '../../config/ormModule'
import { ChapterController } from './chapter.controller'
import { ChapterService } from './chapter.service'

const { service: chapterService, controller: chapterController } =
  composer.createModule('Chapter', ChapterService, ChapterController, {
    injectIntoService: [viewCounter]
  })

export { chapterService, chapterController }
