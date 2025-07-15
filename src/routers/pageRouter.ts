import express from 'express'
import { updateOnePage } from '../controllers/pageController'

const router = express.Router()

router.route('/:id').patch(updateOnePage)

export default router
