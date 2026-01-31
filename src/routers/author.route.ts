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
import { authorController } from '../modules/author.module'
import { CreateAuthorDto } from '../dtos/author/create-author.dto'
import { permissionController } from '../modules/permission.module'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, authorController.findAll)
  .post(
    authController.authProtect,
    permissionController.restrictTo('create_author'),
    validateBodyDto(CreateAuthorDto),
    authorController.creat
  )

router.post(
  '/:id',
  authController.authProtect,
  permissionController.restrictTo('edit_author'),
  validRequiredParams(),
  authorController.specifyAuthorOfManga
)
router.get(
  '/:authorId/type/:type/manga',
  validRequiredParams([
    { param: 'authorId', isNumric: true },
    { param: 'type', isNumric: true }
  ]),
  setPaginationSortation,
  authorController.findOwnManga
)

export default router
