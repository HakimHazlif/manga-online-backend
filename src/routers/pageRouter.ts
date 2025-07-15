import express from 'express'
import {
  addOnePage,
  deleteOnePage,
  getPage,
  updateOnePage
} from '../controllers/pageController'
import { sanitizeBodyFields } from '../controllers/handleFactory'

const router = express.Router()

router.post('/', sanitizeBodyFields('add'), addOnePage)
router
  .route('/:id')
  .get(getPage)
  .patch(sanitizeBodyFields('update', ['chapter_id']), updateOnePage)
  .delete(deleteOnePage)

export default router
