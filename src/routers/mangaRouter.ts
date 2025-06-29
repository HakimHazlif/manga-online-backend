import express from 'express'
import {
  getMangas,
  getTargetManga,
  mostViewedManga
} from '../controllers/mangaController'

const router = express.Router()

router.get('/', getMangas)
router.get('/most-viewed', mostViewedManga)
router.get('/:id', getTargetManga)

export default router
