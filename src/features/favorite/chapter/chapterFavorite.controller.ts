import { BaseController } from '../../../core/controllers/base.controller'
import { IChapterFavorite } from './chapterFavorite.interface'
import { ChapterFavoriteService } from './chapterFavorite.service'

export class ChapterFavoriteController extends BaseController<
  IChapterFavorite,
  ChapterFavoriteService
> {
  constructor(protected readonly FavoriteService: ChapterFavoriteService) {
    super(FavoriteService)
  }
}
