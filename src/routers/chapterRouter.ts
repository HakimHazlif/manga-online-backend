import express from 'express'
import {
  addChapter,
  deleteChapter,
  deleteTaregtPages,
  getChapters,
  getTargetChapter,
  updateChapter
} from '../controllers/chapterController'

const router = express.Router()

router.route('/').get(getChapters).post(addChapter)
router
  .route('/:id')
  .get(getTargetChapter)
  .patch(updateChapter)
  .delete(deleteTaregtPages, deleteChapter)

export default router
