import { IBaseRepository } from '../../core/ports/BaseRepository'
import { OrmModule } from '../../core/ports/OrmModule'
import { BaseService } from '../../core/services/base.service'
import { IBookmark } from './bookmark.interface'

export class BookmarkService extends BaseService<IBookmark> {
  constructor(
    protected readonly bookmarkRepository: IBaseRepository<IBookmark>,
    private readonly ormModule: OrmModule
  ) {
    super(bookmarkRepository, 'bookmarks')
  }

  async getMangaBookmarksCount(mangaId: number): Promise<number> {
    const bookmarks = await this.ormModule.sqlQuery(
      `
      SELECT COUNT(b.id) bookmarksCount FROM bookmarks b
      WHERE b.manga_id = ?
      `,
      [mangaId]
    )

    return bookmarks?.bookmarksCount || 0
  }
}
