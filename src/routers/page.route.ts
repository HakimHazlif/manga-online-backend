import express from 'express'

import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'

import { authController, pageController } from '../config/instances'
import { UpdatePageDto } from '../dtos/page/update-page.dto'
import { CreateSinglePageDto } from '../dtos/page/create-page.dto'

const router = express.Router()

router.post(
  '/',
  authController.authProtect,
  restrictTo('edit_chapter'),
  validateBodyDto(CreateSinglePageDto),
  // sanitizeBodyFields(),
  pageController.creat
)
router
  .route('/:id')
  .get(validRequiredParams(), pageController.findOneById)
  .patch(
    authController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    validateBodyDto(UpdatePageDto),
    // sanitizeBodyFields(['chapter_id']), // make sure the chapter_id must be camallCase or not
    pageController.update
  )
  .delete(
    authController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    pageController.delete
  )

export default router
