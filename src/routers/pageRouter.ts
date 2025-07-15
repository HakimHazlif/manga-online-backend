import express from 'express'
import { getPage, updateOnePage } from '../controllers/pageController'

const router = express.Router()

router.route('/:id').get(getPage).patch(updateOnePage)

export default router
