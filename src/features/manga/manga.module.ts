import { composer } from '../../config/ormModule'
import { MangaController } from './manga.controller'
import { MangaService } from './manga.service'

const {
  repository: mangaRepository,
  service: mangaService,
  controller: mangaController
} = composer.createModule('Manga', MangaService, MangaController)

export { mangaService, mangaController, mangaRepository }
