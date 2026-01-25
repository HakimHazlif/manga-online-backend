import { EntityTarget, Repository } from 'typeorm'
import { BaseService } from '../core/base.service'
import { Favorite } from '../entities/favorite.entity'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'

export class FavoriteService extends BaseService<Favorite> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(Favorite), 'favorites')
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
