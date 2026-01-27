import { BaseService } from '../core/base.service'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'
import { IBookmark } from '../types/entities/bookmark.interface'

export class BookmarkService extends BaseService<IBookmark> {
  constructor(
    protected readonly bookmarkRepository: IBaseRepository<
      IBookmark,
      RepositoryConfig
    >
  ) {
    super(bookmarkRepository, 'bookmarks')
  }

  async getMangaBookmarksCount(mangaId: number): Promise<number> {
    const bookmarks = await this.repository
      .createQueryBuilder('b')
      .select('COUNT(b.id)', 'bookmarksCount')
      .where('b.mangaId = :mangaId', { mangaId })
      .getRawOne()

    return bookmarks?.bookmarksCount || 0
  }
}
