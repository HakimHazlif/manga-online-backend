import express from 'express'
import {
  addAuthor,
  getAuthorManga,
  linkAuthorToManga
} from '../controllers/authorController'
import { sanitizeBodyFields } from '../controllers/handleFactory'

const router = express.Router()

router.post('/', sanitizeBodyFields('add'), addAuthor)
router.post('/:authorId', linkAuthorToManga)
router.get('/:id/type/:type/manga', getAuthorManga)

export default router
