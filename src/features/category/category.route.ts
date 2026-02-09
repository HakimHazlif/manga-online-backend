import express from 'express'
import { categoryController } from './category.module'
import { CreateCategoryDto } from './dto/create-category.dto'
import { permissionController } from '../permission/permission.module'
import { UpdateCategoryDto } from './dto/update-category.dto'
import { setPaginationAndSortation } from '../../middlewares/queries/setPaginationAndSortation.middleware'
import { setFilter } from '../../middlewares/queries/setFilter.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationAndSortation, categoryController.findAll)
  .post(
    authController.authProtect,
    validateBodyDto(CreateCategoryDto),
    permissionController.restrictTo('add_category'),
    categoryController.creat
  )

router.get(
  '/:id/manga',
  validRequiredParams(),
  categoryController.includeRelations('manga'),
  categoryController.findOneById
)

router.use(authController.authProtect)
router
  .route('/:id')
  .patch(
    permissionController.restrictTo('edit_category'),
    validRequiredParams(),
    validateBodyDto(UpdateCategoryDto),
    categoryController.update
  )
  .delete(
    permissionController.restrictTo('delete_category'),
    validRequiredParams(),
    categoryController.delete
  )

export default router
