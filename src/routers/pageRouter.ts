import express from 'express'
import {
  addOnePage,
  deleteOnePage,
  getPage,
  updateOnePage
} from '../controllers/pageController'

const router = express.Router()

router.post('/', addOnePage)
router.route('/:id').get(getPage).patch(updateOnePage).delete(deleteOnePage)

export default router
