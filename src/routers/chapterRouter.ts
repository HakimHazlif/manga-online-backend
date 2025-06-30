import express from 'express'
import { getChapters } from '../controllers/chapterController'

const router = express.Router()

router.get('/', getChapters)

export default router
