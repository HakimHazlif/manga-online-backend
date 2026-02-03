import { ormConfiguration } from '../../config/db'
import { mangaService } from '../manga/manga.module'
import { ChapterController } from './chapter.controller'
import { ChapterService } from './chapter.service'

const { service: chapterService, controller: chapterController } =
  ormConfiguration.createModule('Chapter', ChapterService, ChapterController, {
    injectIntoController: [mangaService]
  })

export { chapterService, chapterController }
