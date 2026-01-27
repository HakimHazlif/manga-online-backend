import { BaseService } from '../core/base.service'
import { Bookmark } from '../entities/bookmark.entity'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'

export class BookmarkService extends BaseService<Bookmark> {
  constructor(
    protected readonly bookmarkRepository: IBaseRepository<
      Bookmark,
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
