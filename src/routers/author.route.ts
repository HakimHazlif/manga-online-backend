import express from 'express'
import {
  addAuthor,
  getAuthorManga,
  linkAuthorToManga
} from '../controllers/author.controller'
import { restrictTo } from '../controllers/auth.controller'
import { authProtect } from '../middlewares/protect.middleware'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'

const router = express.Router()

router.post(
  '/',
  authProtect,
  restrictTo('admin'),
  sanitizeBodyFields('add'),
  addAuthor
)
router.post(
  '/:id',
  authProtect,
  restrictTo('admin'),
  validRequiredParams(),
  linkAuthorToManga
)
router.get(
  '/:id/type/:type/manga',
  validRequiredParams(['id', 'type']),
  getAuthorManga
)

export default router
