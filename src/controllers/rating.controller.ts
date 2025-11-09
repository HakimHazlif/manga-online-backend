import { BaseController } from '../core/base.controller'
import { Rating } from '../entities/rating.entity'
import { RatingService } from '../services/rating.service'

export class RatingController extends BaseController<Rating, RatingService> {
  constructor(ratingService: RatingService) {
    super(ratingService)
  }
}
