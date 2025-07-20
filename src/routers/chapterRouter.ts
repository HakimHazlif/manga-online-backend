import express from 'express'
import {
  addChapter,
  deleteChapter,
  getChapters,
  getTargetChapter,
  updateChapter
} from '../controllers/chapterController'
import { addPages, deleteChapterPages } from '../controllers/pageController'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../controllers/handleFactory'
import { authProtect, restrictTo } from '../controllers/authController'

const router = express.Router()

router
  .route('/')
  .get(getChapters)
  .post(
    authProtect,
    restrictTo('admin'),
    sanitizeBodyFields('add', ['pages']),
    addChapter,
    addPages
  )
router
  .route('/:id')
  .get(validRequiredParams(), getTargetChapter)
  .patch(
    authProtect,
    restrictTo('admin'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['manga_id', 'user_id']),
    updateChapter
  )
  .delete(
    authProtect,
    restrictTo('admin'),
    validRequiredParams(),
    deleteChapterPages,
    deleteChapter
  )

export default router
