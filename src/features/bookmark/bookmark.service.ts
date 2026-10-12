import { BaseService } from '../../core/services/base.service'
import { IMangaBookmark } from './manga/mangaBookmark.interface'

// This class is reservoir. I may in future use it for comment method
export class BookmarkService {
  constructor(
    private readonly mangaBookmarkService: BaseService<IMangaBookmark>,
    private readonly chapterBookmarkService: BaseService<IMangaBookmark>
  ) {}
}
