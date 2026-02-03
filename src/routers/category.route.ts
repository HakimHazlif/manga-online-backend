import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import { authController } from '../config/instances'
import { CreateCategoryDto } from '../dtos/category/create-category.dto'
import { UpdateCategoryDto } from '../dtos/category/update-category.dto'
import { categoryController } from '../modules/category.module'
import { permissionController } from '../modules/permission.module'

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
