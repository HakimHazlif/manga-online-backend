import express from 'express'
import { authorController } from './author.module'
import { permissionController } from '../permission/permission.module'
import { CreateAuthorDto } from './dto/create-author.dto'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { validateFilterDto } from '../../middlewares/queries/validateFilterDto.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'
import { FindAuthorParams } from './dto/find-author.params'
import { LinkAuthorMangaDto } from './dto/link-author-manga.dto'
import { applyCache } from '../../middlewares/applyCache'
import { SortAuthorParams } from './dto/sort-author-params.dto'

const router = express.Router()

router
  .route('/')
  .get(
    validateFilterDto(FindAuthorParams),
    applyPagination,
    applySortingParams(SortAuthorParams),
    applyCache,
    authorController.findAll
  )
  .post(
    authController.authProtect,
    permissionController.restrictTo('create_author'),
    validateBodyDto(CreateAuthorDto),
    authorController.create
  )

router.post(
  '/:id',
  authController.authProtect,
  permissionController.restrictTo('edit_author'),
  validRequiredParams(),
  validateBodyDto(LinkAuthorMangaDto),
  authorController.bindAuthorToManga
)
router.get(
  '/:authorId/type/:type/manga',
  validRequiredParams([
    { param: 'authorId', isNumric: false },
    { param: 'type', isNumric: true }
  ]),
  applyPagination,
  applySortingParams(FindAuthorParams),
  applyCache,
  authorController.findAuthorManga
)

export default router
