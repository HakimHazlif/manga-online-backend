import { bookmarkSelector } from '../../adapters/prisma/selectors/bookmark.selector'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { OrmModule } from '../../core/ports/OrmModule'
import { UserInteractionService } from '../../core/services/userInteraction.service'
import { IBookmark } from './bookmark.interface'

export class BookmarkService extends UserInteractionService<IBookmark> {
  constructor(
    protected readonly bookmarkRepository: IBaseRepository<IBookmark>,
    protected readonly ormModule: OrmModule
  ) {
    const selectBookmark = {
      ...bookmarkSelector,
      ...commonSelector
    }
    super(bookmarkRepository, selectBookmark, 'bookmarks', ormModule)
  }

  async getBookmarkedMangaCount(id: string): Promise<number> {
    const result = await this.repository.aggregate<{
      mangaId: string
      count_id: number
    }>({
      where: { mangaId: id },
      count: { id: true }
    })

    if (!result) return 0
    if (!result?.count_id || typeof result.count_id !== 'number') return 0

    return result.count_id
  }

  async getBookmarkedChaptersCount(id: string): Promise<number> {
    const result = await this.repository.aggregate<{
      chapterId: string
      count_id: number
    }>({
      where: { chapterId: id },
      count: { id: true }
    })

    if (!result) return 0
    if (!result?.count_id || typeof result.count_id !== 'number') return 0

    return result.count_id
  }
}
