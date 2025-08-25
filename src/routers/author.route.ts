import express from 'express'

import { restrictTo } from '../middlewares/protect.middleware'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { AuthorController } from '../controllers/author.controller'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import { authController, authorController } from '../config/instances'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, authorController.findAll)
  .post(
    authController.authProtect,
    restrictTo('create_author'),
    sanitizeBodyFields(),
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
  validRequiredParams([
    { param: 'authorId', isNumric: true },
    { param: 'type', isNumric: true }
  ]),
  setPaginationSortation,
  authorController.findOwnManga
)

export default router
