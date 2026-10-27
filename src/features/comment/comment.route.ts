import express from 'express'
import { commentImageUploader } from '../../config/instances'
import { permissionController } from '../permission/permission.module'
import { CreateCommentDto, CreateImagesDto } from './dto/create-comment.dto'
import { UpdateCommentDto } from './dto/update-comment.dto'
import { DeleteCommentImagesDto } from './dto/delete-comment-images.dto'
import { restrictToUser } from '../../middlewares/protect/restrictToUser.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'
import { CommentModelName, CommentService } from './comment.service'
import { CommentController } from './comment.controller'
import { ReactionController } from './reaction/reaction.controller'
import { ReactionModelName, ReactionService } from './reaction/reaction.service'
import { createReactionRouter } from './reaction/reaction.route'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { commonSortingParams } from '../../common/sorting.params'

/* 
chapters/:id/comments (GET - POST)
chapters/:id/comments/:commentId (GET - POST - PATCH - DELETE)
chapters/:id/comments/:commentId/images (POST - DELETE)
chapters/:id/comments/:commentId/replies (GET)
chapters/:id/comments/admin (GET)
chapters/:id/comments/:commentId/admin (GET, PATCH, DELETE)
*/
/* 
manga/:id/comments (GET - POST)
manga/:id/comments/:commentId (GET - POST - PATCH - DELETE)
manga/:id/comments/:commentId/images (POST - DELETE)
manga/:id/comments/:commentId/replies (GET)
manga/:id/comments/admin (GET)
manga/:id/comments/:commentId/admin (GET, PATCH, DELETE)
*/
/* 
posts/:id/comments (GET - POST)
posts/:id/comments/:commentId (GET - POST - PATCH - DELETE)
posts/:id/comments/:commentId/images (POST - DELETE)
posts/:id/comments/:commentId/replies (GET)
posts/:id/comments/admin (GET)
posts/:id/comments/:commentId/admin (GET, PATCH, DELETE)
*/

export function createCommentRouter<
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
    .get(
      // read comments of a manga, chapter, and post
      validRequiredParams(),
      applyPagination,
      applySortingParams(commonSortingParams),
      authController.getCurrentUser,
      commentController.getUserScopedCommentsByResource
    )
    .post(
      // create a comment to a manga, chapter, post
      authController.authProtect,
      permissionController.restrictTo('add_comment'),
      validRequiredParams(),
      commentImageUploader.uploadCommentImages,
      commentImageUploader.resizeCommentImages,
      validateBodyDto(CreateCommentDto),
      commentController.create
    )

  // by role paramas
  router.route('/admin').get(
    // read comments of a manga, chapter, and post by admin
    authController.authProtect,
    permissionController.restrictTo('view_all_comments'),
    restrictToUser,
    validRequiredParams(),
    applyPagination,
    applySortingParams(commonSortingParams),
    commentController.getAllCommentsByResource
  )

  router
    .route('/:commentId')
    .get(
      // read a comment or reply
      validRequiredParams(requiredParams),
      authController.getCurrentUser,
      commentController.getComment
    )
    .post(
      // create a reply to a comment or reply
      authController.authProtect,
      permissionController.restrictTo('add_comment'),
      validRequiredParams(),
      commentImageUploader.uploadCommentImages,
      commentImageUploader.resizeCommentImages,
      validateBodyDto(CreateCommentDto),
      commentController.create
    )
    .patch(
      // update a comment or reply
      authController.authProtect,
      permissionController.restrictTo('edit_comment'),
      validRequiredParams(requiredParams),
      validateBodyDto(UpdateCommentDto, { allowEmptyObject: true }),
      commentController.updateOwnComment
    )
    .delete(
      // delete a comment or reply
      authController.authProtect,
      permissionController.restrictTo('edit_comment'),
      validRequiredParams(requiredParams),
      commentController.deleteOwnComment
    )

  // update images of a comment or reply
  router
    .route('/:commentId/images')
    .post(
      authController.authProtect,
      permissionController.restrictTo('edit_comment'),
      validRequiredParams(requiredParams),
      commentController.doesTheCommentExist,
      commentImageUploader.uploadCommentImages,
      commentImageUploader.resizeCommentImages,
      validateBodyDto(CreateImagesDto),
      commentController.updateCommentBycreateImages
    )
    .delete(
      authController.authProtect,
      permissionController.restrictTo('edit_comment'),
      validRequiredParams(requiredParams),
      commentController.doesTheCommentExist,
      validateBodyDto(DeleteCommentImagesDto),
      commentController.updateCommentBydeleteImages
    )

  router.get(
    // read replies of a comment or reply
    '/:commentId/replies',
    validRequiredParams(requiredParams),
    applyPagination,
    applySortingParams(commonSortingParams),
    authController.getCurrentUser,
    commentController.getUserScopedCommentsByResource
  )

  router.get(
    // read replies of a comment or reply
    '/:commentId/replies/admin',
    authController.authProtect,
    permissionController.restrictTo('view_all_comments'),
    restrictToUser,
    validRequiredParams(requiredParams),
    applyPagination,
    applySortingParams(commonSortingParams),
    commentController.getAllCommentsByResource
  )

  router
    .route('/:commentId/admin')
    .get(
      // read a comment by admin
      authController.authProtect,
      permissionController.restrictTo('view_all_comments'),
      restrictToUser,
      validRequiredParams(requiredParams),
      commentController.getComment
    )
    .patch(
      // update the status of a comment by admin
      authController.authProtect,
      permissionController.restrictTo('edit_comment'),
      restrictToUser,
      validRequiredParams(requiredParams),
      commentController.updateCommentStatusByAdmin
    )
    .delete(
      // delete a comment by admin
      authController.authProtect,
      permissionController.restrictTo('delete_comment'),
      restrictToUser,
      validRequiredParams(requiredParams),
      commentController.deleteCommentByAdmin
    )

  router.use(
    '/:commentId',
    createReactionRouter(commentController, reactionController)
  )

  return router
}
