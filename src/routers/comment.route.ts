import express from 'express'
import { authController, commentController } from '../config/instances'
import { setPaginationSortation } from '../middlewares/query.middleware'
import { restrictTo } from '../middlewares/protect.middleware'

const router = express.Router({ mergeParams: true })

router.post(
  '/',
  authController.authProtect,
  restrictTo('add_comment'),
  commentController.create
)

router.get('/', setPaginationSortation, commentController.getCommentsByMergedId)

export default router
