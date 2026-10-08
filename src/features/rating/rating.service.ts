import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IRating } from './rating.interface'
import { BaseService } from '../../core/services/base.service'
import { RatingsAvg } from './types/RatingAvg'
import { OrmModule } from '../../core/ports/OrmModule'
import { ratingSelector } from '../../adapters/prisma/selectors/rating.selector'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { joinedUserSelector } from '../../adapters/prisma/selectors/user.selector'
import { SelectConfig } from '../../core/ports/RepositoryOptions'

// TODO: remove unused ormModule parameter of constructor function
export class RatingService extends BaseService<IRating> {
  constructor(
    protected readonly ratingRepository: IBaseRepository<IRating>,
    private readonly ormModule: OrmModule
  ) {
    // TODO: ensure that user select does not throw an error when it is undefined
    const selectRating: SelectConfig<IRating> = {
      ...ratingSelector,
      ...commonSelector,
      user: joinedUserSelector
    }
    super(ratingRepository, selectRating, 'ratings')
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
    const result = await this.repository.aggregate<{
      mangaId: string
      count_id: number
    }>({
      where: { mangaId: id },
      count: { id: true }
    })

    if (!result) return 0
    if (!result?.count_id || typeof result.count_id !== 'number') return 0

    return result.count_id
  }
}
