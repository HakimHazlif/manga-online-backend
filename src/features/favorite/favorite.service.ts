import { IBaseRepository } from '../../core/ports/BaseRepository'
import { OrmModule } from '../../core/ports/OrmModule'
import { BaseService } from '../../core/services/base.service'
import { IFavorite } from './favorite.interface'

export class FavoriteService extends BaseService<IFavorite> {
  constructor(
    protected readonly favoriteRepository: IBaseRepository<IFavorite>,
    private readonly ormModule: OrmModule
  ) {
    super(favoriteRepository, 'favorites')
  }

  async getMangaFavoritesCount(mangaId: number): Promise<number> {
    const favorites = await this.ormModule.sqlQuery(
      `
        SELECT COUNT(f.id) FROM favorites f
        WHERE f.manga_id = ?
      `,
      [mangaId]
    )

    return favorites?.favoritesCount || 0
  }
}
