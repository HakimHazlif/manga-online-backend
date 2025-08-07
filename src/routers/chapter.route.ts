import express from 'express'
import {
  addChapter,
  deleteChapter,
  getChapters,
  getTargetChapter,
  updateChapter
} from '../controllers/chapter.controller'
import { addPages, deleteChapterPages } from '../controllers/page.controller'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { authProtect, restrictTo } from '../middlewares/protect.middleware'
import commentRouter from './comment.route'
import {
  createChapterReview,
  getChapterReviews
} from '../controllers/reviews.controller'
import { createComment } from '../controllers/comment.controller'
import { CommentableTypes } from '../models/comment.model'

const router = express.Router()

router
  .route('/')
  .get(getChapters)
  .post(
    authProtect,
    restrictTo('add_chapter'),
    sanitizeBodyFields('add', ['pages']),
    addChapter,
    addPages
  )

router
  .route('/:id')
  .get(validRequiredParams(), getTargetChapter)
  .patch(
    authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['manga_id', 'user_id']),
    updateChapter
  )
  .delete(
    authProtect,
    restrictTo('delete_chapter'),
    validRequiredParams(),
    deleteChapterPages,
    deleteChapter
  )

// router
// .route('/:id/reviews')
// .get(validRequiredParams(), getChapterReviews)
// .post(
//   authProtect,
//   restrictTo('add_comment'),
//   createComment(CommentableTypes.chapter)
// )

router.use('/:id/comments', commentRouter)

export default router
