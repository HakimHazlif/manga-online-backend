import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IRating } from './rating.interface'
import { BaseService } from '../../core/services/base.service'
import { RatingsAvg } from './types/RatingAvg'
import { ratingSelector } from '../../adapters/prisma/selectors/rating.selector'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { joinedUserSelector } from '../../adapters/prisma/selectors/user.selector'
import { SelectConfig } from '../../core/ports/RepositoryOptions'

export class RatingService extends BaseService<IRating> {
  constructor(protected readonly ratingRepository: IBaseRepository<IRating>) {
    // TODO: ensure that user select does not throw an error when it is undefined
    const selectRating: SelectConfig<IRating> = {
      ...ratingSelector,
      ...commonSelector,
      user: joinedUserSelector
    }
    super(ratingRepository, selectRating, 'ratings')
  }

  async mergeRating({
    ipAddress,
    userId
  }: {
    ipAddress: string | undefined
    userId: string
  }): Promise<void> {
    if (!ipAddress) return

    try {
      await this.repository.update({
        where: { ipAddress },
        data: { userId }
      })
      console.log('Rating merged')
    } catch {
      // silent error
      // to prevent sign up/log in processes to fail, it must be silent.
    }
  }

  async getAverage(mangaId: string): Promise<RatingsAvg> {
    const ratings = (await this.repository.aggregate({
      where: { mangaId },
      count: { id: { AS: 'ratingsCount' } },
      avg: { score: { AS: 'ratingAverage' } }
    })) as { ratingsCount: number; ratingAverage: number }

    // const ratings = await this.ormModule.sqlQuery(
    //   `
    //     SELECT COUNT(r.id) ratingsCount, AVG(r.score) ratingAverage FROM ratings r
    //     WHERE r.manga_id = ?
    //   `,
    //   [mangaId]
    // )

    return {
      ratingsCount: ratings.ratingsCount || 0,
      ratingAverage: ratings.ratingAverage || 0
    }
  }

  async getCount(id: string): Promise<number> {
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
