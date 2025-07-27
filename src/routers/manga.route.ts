import express from 'express'
import {
  getMangas,
  getMangaBySlug,
  getMangaById,
  getMostViewedManga,
  addManga,
  deleteManga,
  getMangaByCategory,
  updateManga,
  getSearchedManga
} from '../controllers/manga.controller'
import { getChaptersOfManga } from '../controllers/chapter.controller'
import {
  extractQueryFilters,
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../controllers/auth.controller'
import { authProtect } from '../middlewares/protect.middleware'

const router = express.Router()

router
  .route('/')
  .get(extractQueryFilters('manga'), getMangas)
  .post(authProtect, restrictTo('admin'), sanitizeBodyFields('add'), addManga)
router.get('/most-viewed', getMostViewedManga)
router.post('/search', getSearchedManga)

router.get(
  '/:id/chapters',
  validRequiredParams(),
  extractQueryFilters('chapter', 'WHERE manga_id = ?', true),
  getChaptersOfManga
)
router.get('/id/:id', validRequiredParams(), getMangaById)
router.get('/slug/:slug', validRequiredParams(['slug']), getMangaBySlug)
router.get('/category/:id', validRequiredParams(), getMangaByCategory)
router
  .route('/:id')
  .patch(
    authProtect,
    restrictTo('admin'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['user_id']),
    updateManga
  )
  .delete(authProtect, restrictTo('admin'), validRequiredParams(), deleteManga)

export default router
