import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'

import { restrictTo } from '../middlewares/protect.middleware'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import { authController, categoryController } from '../config/instances'
import { CreateCategoryDto } from '../dtos/category/create-category.dto'
import { UpdateCategoryDto } from '../dtos/category/update-category.dto'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, categoryController.findAll)
  .post(
    authController.authProtect,
    validateBodyDto(CreateCategoryDto),
    restrictTo('add_category'),
    categoryController.creat
  )

router.get('/:id/manga', validRequiredParams(), categoryController.findOneById)

router.use(authController.authProtect)
router
  .route('/:id')
  .patch(
    restrictTo('edit_category'),
    validRequiredParams(),
    validateBodyDto(UpdateCategoryDto),
    categoryController.update
  )
  .delete(
    restrictTo('delete_category'),
    validRequiredParams(),
    categoryController.delete
  )

export default router
