import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IRating } from './rating.interface'
import { BaseService } from '../../core/services/base.service'
import { RatingsAvg } from './types/RatingAvg'
import { ormModule } from '../../config/ormModule'

export class RatingService extends BaseService<IRating> {
  constructor(protected readonly ratingRepository: IBaseRepository<IRating>) {
    super(ratingRepository, 'ratings')
  }

  async getMangaRatingAvrage(mangaId: number): Promise<RatingsAvg> {
    const ratings = await ormModule.sqlQuery(
      `
        SELECT COUNT(r.id) ratingsCount, AVG(r.score) ratingAvrage FROM ratings r
        WHERE r.manga_id = ?
      `,
      [mangaId]
    )

    return {
      ratingsCount: ratings.ratingsCount || 0,
      ratingAvrage: ratings.ratingAvrage || 0
    }
  }
}
