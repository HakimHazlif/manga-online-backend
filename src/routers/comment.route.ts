import express from 'express'
import { restrictTo } from '../middlewares/protect.middleware'
import { createComment } from '../controllers/comment.controller'
import { UserContoller } from '../controllers/auth.controller'

const userController = new UserContoller()

const router = express.Router({ mergeParams: true })

router.post(
  '/',
  userController.authProtect,
  restrictTo('add_comment'),
  createComment
)

export default router
