import express from 'express'
import { getChapters, getTargetChapter } from '../controllers/chapterController'

const router = express.Router()

router.get('/', getChapters)
router.get('/:id', getTargetChapter)

export default router
