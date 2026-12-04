import { BaseService } from '../../core/services/base.service'
import { IChapterBookmark } from './chapter/chapterBookmark.interface'
import { IMangaBookmark } from './manga/mangaBookmark.interface'

// This class is reservoir. I may in future use it for comment method
export class BookmarkService {
  constructor(
    private readonly mangaBookmarkService: BaseService<IMangaBookmark>,
    private readonly chapterBookmarkService: BaseService<IChapterBookmark>
  ) {}
}
