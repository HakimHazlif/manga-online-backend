import { commonSelector } from '../../../adapters/prisma/selectors/common.selector'
import {
  chapterFavoriteSelector,
  favoriteSelector
} from '../../../adapters/prisma/selectors/favorite.selector'
import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { SelectConfig } from '../../../core/ports/RepositoryOptions'
import { BaseService } from '../../../core/services/base.service'
import { IChapterFavorite } from './chapterFavorite.interface'

export class ChapterFavoriteService extends BaseService<IChapterFavorite> {
  constructor(favoriteRepository: IBaseRepository<IChapterFavorite>) {
    const selectFavorite: SelectConfig<IChapterFavorite> = {
      ...chapterFavoriteSelector,
      ...commonSelector
    }
    super(favoriteRepository, selectFavorite, 'chapterFavorite')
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
