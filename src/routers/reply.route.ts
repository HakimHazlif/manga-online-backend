import express from 'express'
import {
  authController,
  commentImageUploader,
  permissionsController,
  replyController
} from '../config/instances'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { CreateCommentDto } from '../dtos/comment/create-comment.dto'

const router = express.Router({ mergeParams: true })

router.route('/').post(
  authController.authProtect,
  validRequiredParams([
    { param: 'id', isNumric: true },
    { param: 'commentId', isNumric: true }
  ]),
  validateBodyDto(CreateCommentDto),
  permissionsController.restrictTo('add_comment'),
  commentImageUploader.uploadCommentImages,
  commentImageUploader.resizeCommentImages,
  replyController.create
)

export default router
