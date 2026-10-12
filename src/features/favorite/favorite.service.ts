import { BaseService } from '../../core/services/base.service'
import { IChapterFavorite } from './chapter/chapterFavorite.interface'
import { IMangaFavorite } from './manga/mangaFavorite.interface'

// This class is reservoir. I may in future use it for comment method
export class FavoriteService {
  constructor(
    private readonly mangaFavoriteService: BaseService<IMangaFavorite>,
    private readonly chapterFavoriteService: BaseService<IChapterFavorite>
  ) {}
}
