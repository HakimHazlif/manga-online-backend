import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IRating } from './rating.interface'
import { BaseService } from '../../core/services/base.service'
import { RatingsAvg } from './types/RatingAvg'
import { OrmModule } from '../../core/ports/OrmModule'

export class RatingService extends BaseService<IRating> {
  constructor(
    protected readonly ratingRepository: IBaseRepository<IRating>,
    private readonly ormModule: OrmModule
  ) {
    super(ratingRepository, 'ratings')
  }

  async getMangaRatingAvrage(mangaId: string): Promise<RatingsAvg> {
    const ratings = (await this.repository.aggregate({
      where: { mangaId },
      count: { id: { AS: 'ratingsCount' } },
      avg: { score: { AS: 'ratingAvrage' } }
    })) as { ratingsCount: number; ratingAvrage: number }

    // const ratings = await this.ormModule.sqlQuery(
    //   `
    //     SELECT COUNT(r.id) ratingsCount, AVG(r.score) ratingAvrage FROM ratings r
    //     WHERE r.manga_id = ?
    //   `,
    //   [mangaId]
    // )

    return {
      ratingsCount: ratings.ratingsCount || 0,
      ratingAvrage: ratings.ratingAvrage || 0
    }
  }

  async getRatedMangaCount(id: string): Promise<number> {
    const result = (await this.repository.aggregate({
      groupBy: ['id'],
      where: { mangaId: id },
      count: { id: true }
    })) as { id: string; count_id: number }[]

    return result[0]['count_id'] ?? 0
  }
}
