import { composer, ormModule } from '../../config/ormModule'
import { bookmarkRepository } from '../bookmark/bookmark.module'
import { favoriteRepository } from '../favorite/favorite.module'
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
    bookmarkRepository,
    favoriteRepository
  ]
})

export { mangaService, mangaController, mangaRepository }
