import { Repository } from 'typeorm'
import { BaseService } from '../core/base.service'
import { Rating } from '../entities/rating.entity'

export class RatingService extends BaseService<Rating> {
  constructor(ratingRepository: Repository<Rating>) {
    super(ratingRepository, 'ratings')
  }
}
