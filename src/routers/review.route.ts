import express from 'express'
import { authProtect, restrictTo } from '../middlewares/protect.middleware'
import {
  createComment,
  getReviewCommments
} from '../controllers/comment.controller'
import { validRequiredParams } from '../middlewares/request.middleware'

const router = express.Router()

router
  .route('/:id/comments')
  .get(validRequiredParams(), getReviewCommments)
  .post(authProtect, restrictTo('add_comment'), createComment)

export default router
