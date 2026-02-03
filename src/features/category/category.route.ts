import express from 'express'
import {
  setFilter,
  setPaginationSortation
} from '../../middlewares/query.middleware'
import { categoryController } from './category.module'
import { authController } from '../../config/instances'
import {
  validateBodyDto,
  validRequiredParams
} from '../../middlewares/request.middleware'
import { CreateCategoryDto } from '../../dtos/category/create-category.dto'
import { permissionController } from '../permission/permission.module'
import { UpdateCategoryDto } from '../../dtos/category/update-category.dto'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, categoryController.findAll)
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
