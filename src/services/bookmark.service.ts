import { BaseService } from '../core/base.service'
import { Repository } from 'typeorm'
import { Bookmark } from '../entities/bookmark.entity'

export class BookmarkService extends BaseService<Bookmark> {
  constructor(bookmarkRepository: Repository<Bookmark>) {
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
