import express from 'express'
import { getMangas } from '../controllers/mangaController'

const router = express.Router()

router.get('/', getMangas)

export default router
