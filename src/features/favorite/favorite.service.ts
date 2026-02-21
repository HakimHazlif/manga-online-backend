import { ormModule } from '../../config/ormModule'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { BaseService } from '../../core/services/base.service'
import { IFavorite } from './favorite.interface'

export class FavoriteService extends BaseService<IFavorite> {
  constructor(
    protected readonly favoriteRepository: IBaseRepository<IFavorite>
  ) {
    super(favoriteRepository, 'favorites')
  }

  async getMangaFavoritesCount(mangaId: number): Promise<number> {
    const favorites = await ormModule.sqlQuery(
      `
        SELECT COUNT(f.id) FROM favorites f
        WHERE f.manga_id = ?
      `,
      [mangaId]
    )

    return favorites?.favoritesCount || 0
  }
}
