import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../../../middlewares/request.middleware'
import { authController } from '../../../config/instances'
import { UpdatePageDto } from '../../../dtos/page/update-page.dto'
import { CreateSinglePageDto } from '../../../dtos/page/create-page.dto'
import { pageController } from './page.module'
import { permissionController } from '../../permission/permission.module'

const router = express.Router()

router.post(
  '/',
  authController.authProtect,
  permissionController.restrictTo('edit_chapter'),
  validateBodyDto(CreateSinglePageDto),
  pageController.creat
)
router
  .route('/:id')
  .get(validRequiredParams(), pageController.findOneById)
  .patch(
    authController.authProtect,
    permissionController.restrictTo('edit_chapter'),
    validRequiredParams(),
    validateBodyDto(UpdatePageDto),
    pageController.update
  )
  .delete(
    authController.authProtect,
    permissionController.restrictTo('edit_chapter'),
    validRequiredParams(),
    pageController.delete
  )

export default router
