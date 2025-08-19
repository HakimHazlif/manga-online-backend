import express from 'express'

import { restrictTo } from '../middlewares/protect.middleware'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { UserContoller } from '../controllers/auth.controller'
import { AuthorController } from '../controllers/author.controller'
import { setPaginationSortation } from '../middlewares/query.middleware'

const userController = new UserContoller()
const authorController = new AuthorController()

const router = express.Router()

// router.post(
//   '/',
//   userController.authProtect,
//   restrictTo('create_author'),
//   sanitizeBodyFields('add'),
//   addAuthor
// )
// router.post(
//   '/:id',
//   userController.authProtect,
//   restrictTo('edit_author'),
//   validRequiredParams(),
//   linkAuthorToManga
// )
router.get(
  '/:authorId/type/:type/manga',
  validRequiredParams(['authorId', 'type']),
  setPaginationSortation,
  authorController.findOwnManga
)

export default router
