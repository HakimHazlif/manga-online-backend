import { ormConfiguration } from '../../config/db'
import { MangaController } from './manga.controller'
import { MangaService } from './manga.service'

const { service: mangaService, controller: mangaController } =
  ormConfiguration.createModule('Manga', MangaService, MangaController)

export { mangaService, mangaController }
