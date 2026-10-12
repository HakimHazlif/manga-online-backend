import { chapterBookmarkSelector } from '../../../adapters/prisma/selectors/bookmark.selector'
import { commonSelector } from '../../../adapters/prisma/selectors/common.selector'
import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { SelectConfig } from '../../../core/ports/RepositoryOptions'
import { BaseService } from '../../../core/services/base.service'
import { IChapterBookmark } from './chapterBookmark.interface'

export class ChapterBookmarkService extends BaseService<IChapterBookmark> {
  constructor(bookmarkRepository: IBaseRepository<IChapterBookmark>) {
    const selectBookmark: SelectConfig<IChapterBookmark> = {
      ...chapterBookmarkSelector,
      ...commonSelector
    }
    super(bookmarkRepository, selectBookmark, 'chapterBookmark')
  }

  async getItemCount(id: string): Promise<number> {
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
