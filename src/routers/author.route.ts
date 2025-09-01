import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import {
  authController,
  authorController,
  permissionsController
} from '../config/instances'
import { CreateAuthorDto } from '../dtos/author/create-author.dto'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, authorController.findAll)
  .post(
    authController.authProtect,
    permissionsController.restrictTo('create_author'),
    validateBodyDto(CreateAuthorDto),
    authorController.creat
  )

router.post(
  '/:id',
  authController.authProtect,
  permissionsController.restrictTo('edit_author'),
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
