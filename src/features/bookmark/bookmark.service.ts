import { ormModule } from '../../config/ormModule'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { BaseService } from '../../core/services/base.service'
import { IBookmark } from './bookmark.interface'

export class BookmarkService extends BaseService<IBookmark> {
  constructor(
    protected readonly bookmarkRepository: IBaseRepository<IBookmark>
  ) {
    super(bookmarkRepository, 'bookmarks')
  }

  async getMangaBookmarksCount(mangaId: number): Promise<number> {
    const bookmarks = await ormModule.sqlQuery(
      `
      SELECT COUNT(b.id) bookmarksCount FROM bookmarks b
      WHERE b.manga_id = ?
      `,
      [mangaId]
    )

    return bookmarks?.bookmarksCount || 0
  }
}
