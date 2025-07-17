import express from 'express'
import {
  addAuthor,
  getAuthorManga,
  linkAuthorToManga
} from '../controllers/authorController'
import { sanitizeBodyFields } from '../controllers/handleFactory'
import { authProtect, restrictTo } from '../controllers/AuthController'

const router = express.Router()

router.post(
  '/',
  authProtect,
  restrictTo('admin'),
  sanitizeBodyFields('add'),
  addAuthor
)
router.post('/:authorId', authProtect, restrictTo('admin'), linkAuthorToManga)
router.get('/:id/type/:type/manga', getAuthorManga)

export default router
