import ormModule from '../../config/ormModule'
import { MangaController } from './manga.controller'
import { MangaService } from './manga.service'

const {
  repository: mangaRepository,
  service: mangaService,
  controller: mangaController
} = ormModule.createModule('Manga', MangaService, MangaController)

export { mangaService, mangaController, mangaRepository }
