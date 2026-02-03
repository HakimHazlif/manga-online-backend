import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../../middlewares/request.middleware'
import { RatingBodyDto } from '../../dtos/rating/rating-body.dto'
import { authController } from '../../config/instances'
import { getGuestIpAddress } from '../../middlewares/query.middleware'
import { ratingController } from './rating.module'

const router = express.Router({ mergeParams: true })

router
  .route('/guest')
  .get(
    getGuestIpAddress,
    validRequiredParams(),
    ratingController.findGuestRating
  )
  .post(
    getGuestIpAddress,
    validRequiredParams(),
    validateBodyDto(RatingBodyDto),
    ratingController.addRatingByGuest
  )
  .patch(
    getGuestIpAddress,
    validRequiredParams(),
    validateBodyDto(RatingBodyDto),
    ratingController.updateGuestRating
  )

router.get('/avrage', ratingController.findMangaRatingAvrage)

router.use(authController.authProtect)

router
  .route('/')
  .get(validRequiredParams(), ratingController.findOwnRating)
  .post(
    validRequiredParams(),
    validateBodyDto(RatingBodyDto),
    ratingController.addRatingByUser
  )
  .patch(
    validRequiredParams(),
    validateBodyDto(RatingBodyDto),
    ratingController.updateOwnRating
  )
  .delete(validRequiredParams(), ratingController.removeOwnRating)

export default router
