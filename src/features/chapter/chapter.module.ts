import { viewCounter } from '../../config/cache'
import { composer, ormModule } from '../../config/ormModule'
import { mangaRepository } from '../manga/manga.module'
import { permissionService } from '../permission/permission.module'
import { ChapterController } from './chapter.controller'
import { ChapterService } from './chapter.service'

const { service: chapterService, controller: chapterController } =
  composer.createModule('Chapter', ChapterService, ChapterController, {
    injectIntoService: [viewCounter, ormModule, mangaRepository],
    injectIntoController: [permissionService]
  })

export { chapterService, chapterController }
