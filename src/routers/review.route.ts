import express from 'express'
import { authProtect, restrictTo } from '../middlewares/protect.middleware'
import {
  createComment
  // getReviewCommments
} from '../controllers/comment.controller'
import commentRouter from './comment.route'

const router = express.Router()

router.use('/:id/comments', commentRouter)
// .get(validRequiredParams(), getReviewCommments)

export default router
