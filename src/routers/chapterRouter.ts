import express from 'express'
import {
  addChapter,
  deleteChapter,
  getChapters,
  getTargetChapter,
  updateChapter
} from '../controllers/chapterController'
import { addPages, deleteChapterPages } from '../controllers/pageController'
import { sanitizeBodyFields } from '../controllers/handleFactory'

const router = express.Router()

router
  .route('/')
  .get(getChapters)
  .post(sanitizeBodyFields('add', ['pages']), addChapter, addPages)
router
  .route('/:id')
  .get(getTargetChapter)
  .patch(sanitizeBodyFields('update', ['manga_id', 'user_id']), updateChapter)
  .delete(deleteChapterPages, deleteChapter)

export default router
