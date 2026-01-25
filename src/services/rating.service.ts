import { EntityTarget, Repository } from 'typeorm'
import { BaseService } from '../core/base.service'
import { Rating } from '../entities/rating.entity'
import { ratingsAvg } from '../types/rating'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'

export class RatingService extends BaseService<Rating> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(Rating), 'ratings')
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
