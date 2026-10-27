import express from 'express'
import { ReactionDto } from './dto/reaction.dto'
import { validRequiredParams } from '../../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../../user/auth/auth.module'
import { CommentController } from '../comment.controller'
import { CommentModelName, CommentService } from '../comment.service'
import { ReactionController } from './reaction.controller'
import { ReactionModelName, ReactionService } from './reaction.service'

export function createReactionRouter<
  TComment extends CommentModelName,
  TReaction extends ReactionModelName
>(
  commentController: CommentController<TComment, CommentService<TComment>>,
  reactionController: ReactionController<TReaction, ReactionService<TReaction>>
) {
  const router = express.Router({ mergeParams: true })

  const requiredParams = [
    { param: 'id', isNumric: false },
    { param: 'commentId', isNumric: false }
  ]

  router
    .route('/')
    .post(
      authController.authProtect,
      validRequiredParams(requiredParams),
      validateBodyDto(ReactionDto),
      commentController.doesTheCommentExist,
      reactionController.create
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
  return router
}
