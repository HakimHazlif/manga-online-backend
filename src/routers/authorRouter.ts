import express from 'express'
import {
  addAuthor,
  getAuthorManga,
  linkAuthorToManga
} from '../controllers/authorController'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../controllers/handleFactory'
import { authProtect, restrictTo } from '../controllers/authController'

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
