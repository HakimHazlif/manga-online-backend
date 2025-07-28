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
import { authProtect, restrictTo } from '../middlewares/protect.middleware'

const router = express.Router()

router.post(
  '/',
  authProtect,
  restrictTo('edit_chapter'),
  sanitizeBodyFields('add'),
  addOnePage
)
router
  .route('/:id')
  .get(validRequiredParams(), getPage)
  .patch(
    authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['chapter_id']),
    updateOnePage
  )
  .delete(
    authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    deleteOnePage
  )

export default router
