import express from 'express'
import {
  authController,
  commentController,
  reactController
} from '../config/instances'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { ReactionDto } from '../dtos/reaction/reaction.dto'

const router = express.Router()

router
  .route('/:commentId')
  .post(
    authController.authProtect,
    validRequiredParams([{ param: 'commentId', isNumric: true }]),
    validateBodyDto(ReactionDto),
    commentController.doesTheCommentExist,
    reactController.creat
  )
  .patch(
    authController.authProtect,
    validRequiredParams([{ param: 'commentId', isNumric: true }]),
    validateBodyDto(ReactionDto),
    commentController.doesTheCommentExist,
    reactController.update
  )
  .delete(
    authController.authProtect,
    validRequiredParams([{ param: 'commentId', isNumric: true }]),
    commentController.doesTheCommentExist,
    reactController.delete
  )

export default router
