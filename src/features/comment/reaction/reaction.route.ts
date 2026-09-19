import express from 'express'
import { ReactionDto } from './dto/reaction.dto'
import { commentController } from '../comment.module'
import { reactionController } from './reaction.module'
import { validRequiredParams } from '../../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../../user/auth/auth.module'

const router = express.Router()

const requiredParams = [{ param: 'commentId', isNumric: false }]

router
  .route('/:commentId')
  .post(
    authController.authProtect,
    validRequiredParams(requiredParams),
    validateBodyDto(ReactionDto),
    commentController.doesTheCommentExist,
    reactionController.creat
  )
  .patch(
    authController.authProtect,
    validRequiredParams(requiredParams),
    validateBodyDto(ReactionDto),
    commentController.doesTheCommentExist,
    reactionController.update
  )
  .delete(
    authController.authProtect,
    validRequiredParams(requiredParams),
    commentController.doesTheCommentExist,
    reactionController.delete
  )

export default router
