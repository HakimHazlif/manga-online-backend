import express from 'express'
import { authorController } from './author.module'
import { permissionController } from '../permission/permission.module'
import { CreateAuthorDto } from './dto/create-author.dto'
import { setPaginationAndSortation } from '../../middlewares/queries/setPaginationAndSortation.middleware'
import { setFilter } from '../../middlewares/queries/setFilter.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationAndSortation, authorController.findAll)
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
  setPaginationAndSortation,
  authorController.findOwnManga
)

export default router
