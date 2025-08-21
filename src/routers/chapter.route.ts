import express from 'express'
// import {
//   addChapter,
//   deleteChapter,
//   getChapters,
//   getTargetChapter,
//   updateChapter
// } from '../controllers/chapter.controller'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import commentRouter from './comment.route'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import { authController, chapterController } from '../config/instances'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, chapterController.findAll)
  .post(
    authController.authProtect,
    restrictTo('add_chapter'),
    sanitizeBodyFields('add'),
    chapterController.creat
  )

router
  .route('/:id')
  .get(validRequiredParams(), chapterController.findOneById)
  .patch(
    authController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['manga_id', 'user_id', 'pages']),
    chapterController.update
  )
  .delete(
    authController.authProtect,
    restrictTo('delete_chapter'),
    validRequiredParams(),
    chapterController.delete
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
