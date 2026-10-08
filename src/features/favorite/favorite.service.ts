import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { favoriteSelector } from '../../adapters/prisma/selectors/favorite.selector'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { OrmModule } from '../../core/ports/OrmModule'
import { UserInteractionService } from '../../core/services/userInteraction.service'
import { IFavorite } from './favorite.interface'

export class FavoriteService extends UserInteractionService<IFavorite> {
  constructor(
    protected readonly favoriteRepository: IBaseRepository<IFavorite>,
    protected readonly ormModule: OrmModule
  ) {
    const selectFavorite = {
      ...favoriteSelector,
      ...commonSelector
    }
    super(favoriteRepository, selectFavorite, 'favorites', ormModule)
  }

  async getFavoriteMangaCount(id: string): Promise<number> {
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

  async getFavoriteChaptersCount(id: string): Promise<number> {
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
