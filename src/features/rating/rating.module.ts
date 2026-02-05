import ormModule from '../../config/ormModule'
import { RatingController } from './rating.controller'
import { RatingService } from './rating.service'

const { service: ratingService, controller: ratingController } =
  ormModule.createModule('Rating', RatingService, RatingController)

export { ratingService, ratingController }
