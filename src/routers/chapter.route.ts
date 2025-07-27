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
import { restrictTo } from '../controllers/auth.controller'
import { authProtect } from '../middlewares/protect.middleware'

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
