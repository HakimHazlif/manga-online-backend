import { Repository } from 'typeorm'
import { BaseService } from '../core/base.service'
import { Favorite } from '../entities/favorite.entity'

export class FavoriteService extends BaseService<Favorite> {
  constructor(favoriteRepository: Repository<Favorite>) {
    super(favoriteRepository, 'favorites')
  }
}
