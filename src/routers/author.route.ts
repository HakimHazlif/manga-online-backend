import express from 'express'
import {
  addAuthor,
  getAuthorManga,
  linkAuthorToManga
} from '../controllers/author.controller'
import { authProtect, restrictTo } from '../middlewares/protect.middleware'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'

const router = express.Router()

router.post(
  '/',
  authProtect,
  restrictTo('create_author'),
  sanitizeBodyFields('add'),
  addAuthor
)
router.post(
  '/:id',
  authProtect,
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
