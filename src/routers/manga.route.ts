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
  getSearchedManga,
  getHotManga
} from '../controllers/manga.controller'
import { getChaptersOfManga } from '../controllers/chapter.controller'
import {
  extractQueryFilters,
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { authProtect, restrictTo } from '../middlewares/protect.middleware'
import { createReview } from '../controllers/reviews.controller'

const router = express.Router()

router
  .route('/')
  .get(extractQueryFilters('manga'), getMangas)
  .post(
    authProtect,
    restrictTo('add_manga'),
    sanitizeBodyFields('add'),
    addManga
  )
router.get('/most-viewed', getMostViewedManga)
router.get('/hot', getHotManga)
router.post('/search', getSearchedManga)

router.get(
  '/:id/chapters',
  validRequiredParams(),
  extractQueryFilters('chapter', 'WHERE manga_id = ?', true),
  getChaptersOfManga
)
router.get('/id/:id', validRequiredParams(), getMangaById)
router.get('/slug/:slug', validRequiredParams(['slug']), getMangaBySlug)
router.get(
  '/category/:category_id',
  validRequiredParams(['category_id']),
  getMangaByCategory
)
router
  .route('/:id')
  .patch(
    authProtect,
    restrictTo('edit_manga'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['user_id']),
    updateManga
  )
  .delete(
    authProtect,
    restrictTo('delete_manga'),
    validRequiredParams(),
    deleteManga
  )

router
  .route('/:id/reviews')
  .post(authProtect, restrictTo('add_comment'), createReview)

export default router
