import { composer, ormModule } from '../../config/ormModule'
import { MangaController } from './manga.controller'
import { MangaService } from './manga.service'

const {
  repository: mangaRepository,
  service: mangaService,
  controller: mangaController
} = composer.createModule('Manga', MangaService, MangaController, {
  injectIntoService: [ormModule]
})

export { mangaService, mangaController, mangaRepository }
