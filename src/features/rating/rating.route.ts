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
    ratingController.findOneByGuest
  )
  .post(
    getGuestIpAddress,
    validRequiredParams(),
    validateBodyDto(RatingBodyDto),
    ratingController.addByGuest
  )
  .patch(
    getGuestIpAddress,
    validRequiredParams(),
    validateBodyDto(RatingBodyDto),
    ratingController.updateByGuest
  )

router.get('/average', validRequiredParams(), ratingController.findAverage)

router.use(authController.authProtect)

router
  .route('/')
  .get(validRequiredParams(), ratingController.findOneOwn)
  .post(
    validRequiredParams(),
    validateBodyDto(RatingBodyDto),
    ratingController.add
  )
  .patch(
    validRequiredParams(),
    validateBodyDto(RatingBodyDto),
    ratingController.updateOwn
  )
  .delete(validRequiredParams(), ratingController.removeOwn)

// router.get(
//   '/merge',
//   validRequiredParams(),
//   getGuestIpAddress,
//   ratingController.mergeRating
// )

export default router
