import { IBaseRepository } from '../../core/ports/BaseRepository'
import { OrmModule } from '../../core/ports/OrmModule'
import { UserInteractionService } from '../../core/services/userInteraction.service'
import { IFavorite } from './favorite.interface'

export class FavoriteService extends UserInteractionService<IFavorite> {
  constructor(
    protected readonly favoriteRepository: IBaseRepository<IFavorite>,
    protected readonly ormModule: OrmModule
  ) {
    super(favoriteRepository, 'favorites', ormModule)
  }

  async getFavoriteMangaCount(id: number): Promise<number> {
    const result = (await this.repository.aggregate({
      groupBy: ['id'],
      where: { mangaId: id },
      count: { id: true }
    })) as { id: string; count_id: number }[]

    return result[0]['count_id'] ?? 0
  }

  async getFavoriteChaptersCount(id: number): Promise<number> {
    const result = (await this.repository.aggregate({
      groupBy: ['id'],
      where: { chapterId: id },
      count: { id: true }
    })) as { id: string; count_id: number }[]

    return result[0]['count_id'] ?? 0
  }
}
