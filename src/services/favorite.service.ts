import { BaseService } from '../core/base.service'
import { Favorite } from '../entities/favorite.entity'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'

export class FavoriteService extends BaseService<Favorite> {
  constructor(
    protected readonly favoriteRepository: IBaseRepository<
      Favorite,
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
