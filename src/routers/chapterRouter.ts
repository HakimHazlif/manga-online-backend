import express from 'express'
import {
  addChapter,
  deleteChapter,
  deleteTaregtPages,
  getChapters,
  getTargetChapter
} from '../controllers/chapterController'

const router = express.Router()

router.route('/').get(getChapters).post(addChapter)
router
  .route('/:id')
  .get(getTargetChapter)
  .delete(deleteTaregtPages, deleteChapter)

export default router
