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
}
