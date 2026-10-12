import { commonSelector } from '../../../adapters/prisma/selectors/common.selector'
import { mangaFavoriteSelector } from '../../../adapters/prisma/selectors/favorite.selector'
import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { SelectConfig } from '../../../core/ports/RepositoryOptions'
import { BaseService } from '../../../core/services/base.service'
import { IMangaFavorite } from './mangaFavorite.interface'

export class MangaFavoriteService extends BaseService<IMangaFavorite> {
  constructor(favoriteRepository: IBaseRepository<IMangaFavorite>) {
    const selectFavorite: SelectConfig<IMangaFavorite> = {
      ...mangaFavoriteSelector,
      ...commonSelector
    }
    super(favoriteRepository, selectFavorite, 'mangaFavorite')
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
