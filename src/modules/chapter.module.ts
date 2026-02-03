import { ormConfiguration } from '../config/db'
import { ChapterController } from '../controllers/chapter.controller'
import { ChapterService } from '../services/chapter.service'
import { mangaService } from './manga.module'

const { service: chapterService, controller: chapterController } =
  ormConfiguration.createModule('Chapter', ChapterService, ChapterController, {
    injectIntoController: [mangaService]
  })

export { chapterService, chapterController }
