import { composer } from '../../config/ormModule'
import { mangaRepository } from '../manga/manga.module'
import { ComictypeController } from './comictype.controller'
import { ComictypeService } from './comictype.service'

const {
  service: comictypeService,
  controller: comictypeController,
  repository: comictypeRepository
} = composer.createModule('Comictype', ComictypeService, ComictypeController, {
  injectIntoService: [mangaRepository]
})

export { comictypeService, comictypeController, comictypeRepository }
