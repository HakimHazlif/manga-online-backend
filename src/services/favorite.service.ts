import { BaseService } from '../core/base.service'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'
import { IFavorite } from '../types/entities/favorite.interface'

export class FavoriteService extends BaseService<IFavorite> {
  constructor(
    protected readonly favoriteRepository: IBaseRepository<
      IFavorite,
      RepositoryConfig
    >
  ) {
    super(favoriteRepository, 'favorites')
  }

  async getMangaFavoritesCount(mangaId: number): Promise<number> {
    const favorites = await this.repository
      .createQueryBuilder('f')
      .select('COUNT(f.id)', 'favoritesCount')
      .where('f.mangaId = :mangaId', { mangaId })
      .getRawOne()

    return favorites?.favoritesCount || 0
  }
}
