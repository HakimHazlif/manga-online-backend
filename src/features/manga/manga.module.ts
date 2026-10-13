import { composer, ormModule } from '../../config/ormModule'
import { mangaBookmarkRepository } from '../bookmark/manga/mangaBookmark.module'
import { mangaFavoriteRepository } from '../favorite/manga/mangaFavorite.module'
import { ratingRepository } from '../rating/rating.module'
import { MangaController } from './manga.controller'
import { MangaService } from './manga.service'

const {
  repository: mangaRepository,
  service: mangaService,
  controller: mangaController
} = composer.createModule('Manga', MangaService, MangaController, {
  injectIntoService: [
    ormModule,
    ratingRepository,
    mangaBookmarkRepository,
    mangaFavoriteRepository
  ]
})

export { mangaService, mangaController, mangaRepository }
