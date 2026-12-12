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
import {
  mangaSortingParams,
  SortMangaParams
} from '../manga/dto/sortMangaParams.dto'
import { categorySotringParams } from './dto/sortCategory.params'

const router = express.Router()

router
  .route('/')
  .get(
    validateFilterDto(FindCategoryParams),
    applyPagination,
    applySortingParams(categorySotringParams),
    categoryController.findAll
  )
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_category'),
    validateBodyDto(CreateCategoryDto),
    categoryController.create
  )

// The dashboard list: every category with the number of manga bound to it
router.get(
  '/manage',
  authController.authProtect,
  permissionController.restrictTo('manage_categories'),
  validateFilterDto(FindCategoryParams),
  applyPagination,
  applySortingParams(categorySotringParams),
  categoryController.findAllForManagement
)

router.get(
  '/:id/manga',
  validRequiredParams(FindMangaByCategoryId),
  applyPagination,
  applySortingParams(mangaSortingParams),
  mangaController.getByCategoryId
)

router.use(authController.authProtect)
router
  .route('/:id')
  .patch(
    permissionController.restrictTo('edit_category'),
    validRequiredParams(),
    validateBodyDto(UpdateCategoryDto, { allowEmptyObject: true }),
    categoryController.update
  )
  .delete(
    permissionController.restrictTo('delete_category'),
    validRequiredParams(),
    categoryController.delete
  )

export default router
