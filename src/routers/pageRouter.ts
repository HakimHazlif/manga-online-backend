import express from 'express'
import {
  addOnePage,
  deleteOnePage,
  getPage,
  updateOnePage
} from '../controllers/pageController'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../controllers/handleFactory'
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
  .get(validRequiredParams(), getPage)
  .patch(
    authProtect,
    restrictTo('admin'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['chapter_id']),
    updateOnePage
  )
  .delete(
    authProtect,
    restrictTo('admin'),
    validRequiredParams(),
    deleteOnePage
  )

export default router
