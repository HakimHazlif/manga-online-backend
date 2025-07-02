import express from 'express'
import {
  getMangas,
  getTargetManga,
  mostViewedManga,
  addManga
} from '../controllers/mangaController'

const router = express.Router()

router.route('/').get(getMangas).post(addManga)
router.get('/most-viewed', mostViewedManga)
router.get('/:id', getTargetManga)

export default router
