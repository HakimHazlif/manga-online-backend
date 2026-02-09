import express from 'express'

import { RatingBodyDto } from './dto/rating-body.dto'
import { ratingController } from './rating.module'
import { getGuestIpAddress } from '../../middlewares/queries/getGuestIpAddress.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'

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
