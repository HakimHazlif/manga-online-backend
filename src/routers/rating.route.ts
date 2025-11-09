import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { RatingBodyDto } from '../dtos/rating/rating-body.dto'
import { authController, ratingController } from '../config/instances'

const router = express.Router({ mergeParams: true })

router.post(
  '/guest',
  validRequiredParams(),
  validateBodyDto(RatingBodyDto),
  ratingController.addRatingByGuest
)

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
