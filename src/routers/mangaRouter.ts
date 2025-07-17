import express from 'express'
import {
  getMangas,
  getMangaBySlug,
  getMangaById,
  getMostViewedManga,
  addManga,
  deleteManga,
  getMangaByCategory,
  updateManga
} from '../controllers/mangaController'
import { getChaptersOfManga } from '../controllers/chapterController'
import {
  extractQueryFilters,
  sanitizeBodyFields
} from '../controllers/handleFactory'
import { authProtect } from '../controllers/AuthController'

const router = express.Router()

router
  .route('/')
  .get(extractQueryFilters('manga'), getMangas)
  .post(authProtect, sanitizeBodyFields('add'), addManga)
router.get('/most-viewed', getMostViewedManga)
router.get(
  '/:id/chapters',
  extractQueryFilters('chapter', 'WHERE manga_id = ?', true),
  getChaptersOfManga
)
router.get('/id/:id', getMangaById)
router.get('/slug/:slug', getMangaBySlug)
router.get('/category/:id', getMangaByCategory)
router
  .route('/:id')
  .patch(authProtect, sanitizeBodyFields('update', ['user_id']), updateManga)
  .delete(authProtect, deleteManga)

export default router
