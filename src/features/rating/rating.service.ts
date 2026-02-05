import {
  IBaseRepository,
  RepositoryConfig
} from '../../core/ports/BaseRepository'
import { IRating } from './rating.interface'
import { BaseService } from '../../core/services/base.service'
import { RatingsAvg } from './types/RatingAvg'

export class RatingService extends BaseService<IRating> {
  constructor(
    protected readonly ratingRepository: IBaseRepository<
      IRating,
      RepositoryConfig
    >
  ) {
    super(ratingRepository, 'ratings')
  }

  async getMangaRatingAvrage(mangaId: number): Promise<RatingsAvg> {
    const ratings = await this.repository
      .createQueryBuilder('r')
      .select('COUNT(r.id)', 'ratingsCount')
      .addSelect('AVG(r.score)', 'ratingAvrage')
      .where('r.mangaId = :mangaId', { mangaId })
      .getRawOne()

    return {
      ratingsCount: ratings.ratingsCount || 0,
      ratingAvrage: ratings.ratingAvrage || 0
    }
  }
}
