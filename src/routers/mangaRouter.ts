import express from 'express'
import {
  getMangas,
  getMangaBySlug,
  getMangaById,
  getMostViewedManga,
  addManga,
  deleteManga,
  getMangaByCategory
} from '../controllers/mangaController'
import { getChaptersOfManga } from '../controllers/chapterController'

const router = express.Router()

router.route('/').get(getMangas).post(addManga)
router.get('/most-viewed', getMostViewedManga)
router.get('/:id/chapters', getChaptersOfManga)
router.get('/id/:id', getMangaById)
router.get('/slug/:slug', getMangaBySlug)
router.get('/category/:categoryId', getMangaByCategory)
router.delete('/:id', deleteManga)

export default router
