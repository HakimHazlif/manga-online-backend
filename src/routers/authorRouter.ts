import express from 'express'
import { getAuthorManga } from '../controllers/authorController'

const router = express.Router()

router.get('/:id/type/:type/manga', getAuthorManga)

export default router
