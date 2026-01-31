import { ormConfiguration } from '../config/db'
import { RatingController } from '../controllers/rating.controller'
import { RatingService } from '../services/rating.service'

const { service: ratingService, controller: ratingController } =
  ormConfiguration.createModule('Author', RatingService, RatingController)

export { ratingService, ratingController }
