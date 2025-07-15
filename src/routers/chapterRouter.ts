import express from 'express'
import {
  addChapter,
  deleteChapter,
  getChapters,
  getTargetChapter,
  updateChapter
} from '../controllers/chapterController'
import { addPages, deleteChapterPages } from '../controllers/pageController'

const router = express.Router()

router.route('/').get(getChapters).post(addChapter, addPages)
router
  .route('/:id')
  .get(getTargetChapter)
  .patch(updateChapter)
  .delete(deleteChapterPages, deleteChapter)

export default router
