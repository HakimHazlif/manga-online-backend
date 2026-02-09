import express from 'express'
import { ReactionDto } from './dto/reaction.dto'
import { commentController } from '../comment/comment.module'
import { reactionController } from './reaction.module'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'

const router = express.Router()

router
  .route('/:commentId')
  .post(
    authController.authProtect,
    validRequiredParams([{ param: 'commentId', isNumric: true }]),
    validateBodyDto(ReactionDto),
    commentController.doesTheCommentExist,
    reactionController.creat
  )
  .patch(
    authController.authProtect,
    validRequiredParams([{ param: 'commentId', isNumric: true }]),
    validateBodyDto(ReactionDto),
    commentController.doesTheCommentExist,
    reactionController.update
  )
  .delete(
    authController.authProtect,
    validRequiredParams([{ param: 'commentId', isNumric: true }]),
    commentController.doesTheCommentExist,
    reactionController.delete
  )

export default router
