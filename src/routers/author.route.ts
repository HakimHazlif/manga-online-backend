import express from 'express'

import { restrictTo } from '../middlewares/protect.middleware'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { AuthController } from '../controllers/auth.controller'
import { AuthorController } from '../controllers/author.controller'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'

const authController = new AuthController()
const authorController = new AuthorController()

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, authorController.findAll)
  .post(
    authController.authProtect,
    restrictTo('create_author'),
    sanitizeBodyFields('add'),
    authorController.creat
  )
router.post(
  '/:id',
  authController.authProtect,
  restrictTo('edit_author'),
  validRequiredParams(),
  authorController.specifyAuthorOfManga
)
router.get(
  '/:authorId/type/:type/manga',
  validRequiredParams(['authorId', 'type']),
  setPaginationSortation,
  authorController.findOwnManga
)

export default router
