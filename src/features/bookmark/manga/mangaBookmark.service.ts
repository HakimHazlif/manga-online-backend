import { mangaBookmarkSelector } from '../../../adapters/prisma/selectors/bookmark.selector'
import { commonSelector } from '../../../adapters/prisma/selectors/common.selector'
import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { SelectConfig } from '../../../core/ports/RepositoryOptions'
import { BaseService } from '../../../core/services/base.service'
import { BookmarkService } from '../bookmark.service'
import { IMangaBookmark } from './mangaBookmark.interface'

export class MangaBookmarkService extends BaseService<IMangaBookmark> {
  constructor(bookmarkRepository: IBaseRepository<IMangaBookmark>) {
    const selectBookmark: SelectConfig<IMangaBookmark> = {
      ...mangaBookmarkSelector,
      ...commonSelector
    }
    super(bookmarkRepository, selectBookmark, 'mangaBookmark')
  }

  async getItemCount(id: string): Promise<number> {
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
}
// export class MangaBookmarkService extends BookmarkService<'mangaBookmark'> {
//   constructor(bookmarkRepository: IBaseRepository<IMangaBookmark>) {
//     const selectBookmark: SelectConfig<IMangaBookmark> = {
//       ...mangaBookmarkSelector,
//       ...commonSelector
//     }
//     super(bookmarkRepository, selectBookmark, 'mangaBookmark')
//   }

//   async getBookmarkedMangaCount(id: string): Promise<number> {
//     const result = await this.repository.aggregate<{
//       mangaId: string
//       count_id: number
//     }>({
//       where: { mangaId: id },
//       count: { id: true }
//     })

//     if (!result) return 0
//     if (!result?.count_id || typeof result.count_id !== 'number') return 0

//     return result.count_id
//   }
// }
