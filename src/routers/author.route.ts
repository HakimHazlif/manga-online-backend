import express from 'express'
import {
  addAuthor,
  getAuthorManga,
  linkAuthorToManga
} from '../controllers/author.controller'
import { restrictTo } from '../middlewares/protect.middleware'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { UserContoller } from '../controllers/auth.controller'

const userController = new UserContoller()

const router = express.Router()

router.post(
  '/',
  userController.authProtect,
  restrictTo('create_author'),
  sanitizeBodyFields('add'),
  addAuthor
)
router.post(
  '/:id',
  userController.authProtect,
  restrictTo('edit_author'),
  validRequiredParams(),
  linkAuthorToManga
)
router.get(
  '/:author_id/type/:type/manga',
  validRequiredParams(['author_id', 'type']),
  getAuthorManga
)

export default router
