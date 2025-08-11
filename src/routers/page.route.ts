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
import { restrictTo } from '../middlewares/protect.middleware'
import { UserContoller } from '../controllers/auth.controller'

const userController = new UserContoller()

const router = express.Router()

router.post(
  '/',
  userController.authProtect,
  restrictTo('edit_chapter'),
  sanitizeBodyFields('add'),
  addOnePage
)
router
  .route('/:id')
  .get(validRequiredParams(), getPage)
  .patch(
    userController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['chapter_id']),
    updateOnePage
  )
  .delete(
    userController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    deleteOnePage
  )

export default router
