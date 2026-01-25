import { BaseService } from '../core/base.service'
import { EntityTarget, Repository } from 'typeorm'
import { Bookmark } from '../entities/bookmark.entity'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'

export class BookmarkService extends BaseService<Bookmark> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(Bookmark), 'bookmarks')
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
