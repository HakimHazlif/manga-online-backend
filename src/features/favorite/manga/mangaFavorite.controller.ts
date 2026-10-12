import { BaseController } from '../../../core/controllers/base.controller'
import { IMangaFavorite } from './mangaFavorite.interface'
import { MangaFavoriteService } from './mangaFavorite.service'

export class MangaFavoriteController extends BaseController<
  IMangaFavorite,
  MangaFavoriteService
> {
  constructor(protected readonly bookmarkService: MangaFavoriteService) {
    super(bookmarkService)
  }
}
