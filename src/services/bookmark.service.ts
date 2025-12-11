import { BaseService } from '../core/base.service'
import { EntityTarget, Repository } from 'typeorm'
import { Bookmark } from '../entities/bookmark.entity'

export class BookmarkService extends BaseService<Bookmark> {
  constructor(entity: EntityTarget<Bookmark>) {
    super(entity, 'bookmarks')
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
