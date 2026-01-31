import { ormConfiguration } from '../config/db'
import { MangaController } from '../controllers/manga.controller'
import { MangaService } from '../services/manga.service'

const { service: mangaService, controller: mangaController } =
  ormConfiguration.createModule('Author', MangaService, MangaController)

export { mangaService, mangaController }
