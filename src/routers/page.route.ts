import express from 'express'

import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import { UserContoller } from '../controllers/auth.controller'
import { PageContoller } from '../controllers/page.controller'

const userController = new UserContoller()
const pageContoller = new PageContoller()

const router = express.Router()

router.post(
  '/',
  userController.authProtect,
  restrictTo('edit_chapter'),
  sanitizeBodyFields('add'),
  pageContoller.creat
)
router
  .route('/:id')
  .get(validRequiredParams(), pageContoller.findOneById)
  .patch(
    userController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['chapter_id']),
    pageContoller.update
  )
  .delete(
    userController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    pageContoller.delete
  )

export default router
