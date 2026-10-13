import express from 'express'
import { categoryController } from './category.module'
import { CreateCategoryDto } from './dto/create-category.dto'
import { permissionController } from '../permission/permission.module'
import { UpdateCategoryDto } from './dto/update-category.dto'
import { validateFilterDto } from '../../middlewares/queries/validateFilterDto.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'
import { FindCategoryParams } from './dto/find-category.params'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { mangaController } from '../manga/manga.module'
import { FindMangaByCategoryId } from './dto/catergoryParam.dto'
import { SortMangaParams } from '../manga/dto/sortMangaParams.dto'
import { SortCategoryParams } from './dto/sortCategory.params'

const router = express.Router()

router
  .route('/')
  .get(
    validateFilterDto(FindCategoryParams),
    applyPagination,
    applySortingParams(SortCategoryParams),
    categoryController.findAll
  )
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_category'),
    validateBodyDto(CreateCategoryDto),
    categoryController.create
  )

router.get(
  '/:id/manga',
  validRequiredParams(FindMangaByCategoryId),
  applyPagination,
  applySortingParams(SortMangaParams),
  mangaController.getByCategoryId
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
