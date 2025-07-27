import express from 'express'
import {
  addOnePage,
  deleteOnePage,
  getPage,
  updateOnePage
} from '../controllers/page.controller'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../controllers/auth.controller'
import { authProtect } from '../middlewares/protect.middleware'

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
