import { BaseController } from '../core/base.controller'
import { Rating } from '../entities/rating.entity'
import { RatingService } from '../services/rating.service'
import catchAsync from '../utils/catchAsync'
import { CreatedResponse } from '../utils/successfulResponse.class'

export class RatingController extends BaseController<Rating, RatingService> {
  constructor(ratingService: RatingService) {
    super(ratingService)
  }

  addRatingByUser = catchAsync(async (req, res, next) => {
    const newRating = {
      userId: req.user?.id as number,
      mangaId: Number(req.params.id),
      score: Number(req.body.score)
    }

    const item = await this.service.createOne(newRating)

    new CreatedResponse(res, item).send()
  })

  addRatingByGuest = catchAsync(async (req, res, next) => {
    const forwardedFor = req.headers['x-forwarded-for']
    const ipAddress =
      req.ip ||
      (typeof forwardedFor === 'string'
        ? forwardedFor.split(',')[0]
        : forwardedFor?.[0]) ||
      req.socket.remoteAddress

    const newRating = {
      ipAddress,
      mangaId: Number(req.params.id),
      score: Number(req.body.score)
    }

    const item = await this.service.createOne(newRating)

    new CreatedResponse(res, item).send()
  })
}
