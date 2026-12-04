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
    // Let's assume that the user has already rated the manga as a guest, and now they are logged in. We want to merge the guest rating with the user's account.
    // What if a authorized user has already rated the manga and logged out, and then rated the manga as a guest? In this case, we will have two ratings for the same manga by the same user. Then if this user logged in again, we will give the proirity to the authorized user's rating by find the user's rating and delete the guest rating. This is because the authorized user's rating is more reliable than the guest rating.
    // That will prevent the user from having two ratings for the same manga if he/she rated the manga as a guest via two devices, and then logged in via one of the devices.
    try {
      const ratings = await this.repository.find({
        where: { userId }
      })

      const mangaIds = ratings.map((r) => r.mangaId)

      // Delete any potential conflict and redundant ratings of a user first
      await Promise.all(
        mangaIds.map((mangaId) =>
          this.repository.update({
            where: { mangaId },
            data: { userId, ipAddress: null }
          })
        )
      )

      if (!ipAddress) return

      // Then update the guest ratings to be associated with the user.
      await this.repository.update({
        where: { ipAddress },
        data: { userId, ipAddress: null }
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
