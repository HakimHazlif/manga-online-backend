import express from 'express'
import { UpdatePageDto } from './dto/update-page.dto'
import { CreateSinglePageDto } from './dto/create-page.dto'
import { pageController } from './page.module'
import { permissionController } from '../../permission/permission.module'
import { validRequiredParams } from '../../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../../user/auth/auth.module'

const router = express.Router()

router.post(
  '/',
  authController.authProtect,
  permissionController.restrictTo('edit_chapter', 'edit_any_chapter'),
  validateBodyDto(CreateSinglePageDto),
  pageController.strictToChapterOwner,
  pageController.create
)
router
  .route('/:id')
  .get(validRequiredParams(), pageController.findOneById)
  .patch(
    authController.authProtect,
    permissionController.restrictTo('edit_chapter', 'edit_any_chapter'),
    validRequiredParams(),
    pageController.strictToChapterOwner,
    validateBodyDto(UpdatePageDto, { allowEmptyObject: true }),
    pageController.update
  )
  .delete(
    authController.authProtect,
    permissionController.restrictTo('edit_chapter', 'edit_any_chapter'),
    validRequiredParams(),
    pageController.strictToChapterOwner,
    pageController.delete
  )

export default router
