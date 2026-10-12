import { composer } from '../../config/ormModule'
import { ChapterController } from './chapter.controller'
import { ChapterService } from './chapter.service'

const { service: chapterService, controller: chapterController } =
  composer.createModule('Chapter', ChapterService, ChapterController)

export { chapterService, chapterController }
