import express from 'express'

import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'

import { authController, pageController } from '../config/instances'

const router = express.Router()

router.post(
  '/',
  authController.authProtect,
  restrictTo('edit_chapter'),
  sanitizeBodyFields('add'),
  pageController.creat
)
router
  .route('/:id')
  .get(validRequiredParams(), pageController.findOneById)
  .patch(
    authController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['chapter_id']),
    pageController.update
  )
  .delete(
    authController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    pageController.delete
  )

export default router
