import express from 'express'
import {
  getMangas,
  getTargetManga,
  getMostViewedManga,
  addManga,
  deleteManga
} from '../controllers/mangaController'
import { getChaptersOfManga } from '../controllers/chapterController'

const router = express.Router()

router.route('/').get(getMangas).post(addManga)
router.get('/most-viewed', getMostViewedManga)
router.route('/:id').get(getTargetManga).delete(deleteManga)
router.get('/:id/chapters', getChaptersOfManga)

export default router
