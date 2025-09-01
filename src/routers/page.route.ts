import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import {
  authController,
  pageController,
  permissionsController
} from '../config/instances'
import { UpdatePageDto } from '../dtos/page/update-page.dto'
import { CreateSinglePageDto } from '../dtos/page/create-page.dto'

const router = express.Router()

router.post(
  '/',
  authController.authProtect,
  permissionsController.restrictTo('edit_chapter'),
  validateBodyDto(CreateSinglePageDto),
  pageController.creat
)
router
  .route('/:id')
  .get(validRequiredParams(), pageController.findOneById)
  .patch(
    authController.authProtect,
    permissionsController.restrictTo('edit_chapter'),
    validRequiredParams(),
    validateBodyDto(UpdatePageDto),
    pageController.update
  )
  .delete(
    authController.authProtect,
    permissionsController.restrictTo('edit_chapter'),
    validRequiredParams(),
    pageController.delete
  )

export default router
