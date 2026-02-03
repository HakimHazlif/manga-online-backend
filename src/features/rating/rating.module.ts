import { ormConfiguration } from '../../config/db'
import { RatingController } from './rating.controller'
import { RatingService } from './rating.service'

const { service: ratingService, controller: ratingController } =
  ormConfiguration.createModule('Rating', RatingService, RatingController)

export { ratingService, ratingController }
