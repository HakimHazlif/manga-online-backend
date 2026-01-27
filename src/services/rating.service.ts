import { BaseService } from '../core/base.service'
import { ratingsAvg } from '../types/rating'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'
import { IRating } from '../types/entities/rating.interface'

export class RatingService extends BaseService<IRating> {
  constructor(
    protected readonly ratingRepository: IBaseRepository<
      IRating,
      RepositoryConfig
    >
  ) {
    super(ratingRepository, 'ratings')
  }

  async getMangaRatingAvrage(mangaId: number): Promise<ratingsAvg> {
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
