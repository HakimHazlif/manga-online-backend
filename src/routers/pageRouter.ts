import express from 'express'
import {
  addOnePage,
  deleteOnePage,
  getPage,
  updateOnePage
} from '../controllers/pageController'
import { sanitizeBodyFields } from '../controllers/handleFactory'
import { authProtect, restrictTo } from '../controllers/AuthController'

const router = express.Router()

router.post(
  '/',
  authProtect,
  restrictTo('admin'),
  sanitizeBodyFields('add'),
  addOnePage
)
router
  .route('/:id')
  .get(getPage)
  .patch(
    authProtect,
    restrictTo('admin'),
    sanitizeBodyFields('update', ['chapter_id']),
    updateOnePage
  )
  .delete(authProtect, restrictTo('admin'), deleteOnePage)

export default router
