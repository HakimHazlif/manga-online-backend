import express from 'express'
import { getMangas, getTargetManga } from '../controllers/mangaController'

const router = express.Router()

router.get('/', getMangas)
router.get('/:id', getTargetManga)

export default router
