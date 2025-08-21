import express from 'express'

import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import { AuthController } from '../controllers/auth.controller'
import { PageContoller } from '../controllers/page.controller'

const authController = new AuthController()
const pageContoller = new PageContoller()

const router = express.Router()

router.post(
  '/',
  authController.authProtect,
  restrictTo('edit_chapter'),
  sanitizeBodyFields('add'),
  pageContoller.creat
)
router
  .route('/:id')
  .get(validRequiredParams(), pageContoller.findOneById)
  .patch(
    authController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['chapter_id']),
    pageContoller.update
  )
  .delete(
    authController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    pageContoller.delete
  )

export default router
