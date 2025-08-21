import express from 'express'
import { restrictTo } from '../middlewares/protect.middleware'
import { createComment } from '../controllers/comment.controller'
import { AuthController } from '../controllers/auth.controller'

const authController = new AuthController()

const router = express.Router({ mergeParams: true })

router.post(
  '/',
  authController.authProtect,
  restrictTo('add_comment'),
  createComment
)

export default router
