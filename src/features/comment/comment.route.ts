import express from 'express'
import { commentImageUploader } from '../../config/instances'
import { commentController } from './comment.module'
import { permissionController } from '../permission/permission.module'
import { CreateCommentDto, CreateImagesDto } from './dto/create-comment.dto'
import { UpdateCommentDto } from './dto/update-comment.dto'
import { DeleteCommentImagesDto } from './dto/delete-comment-images.dto'
import { restrictToUser } from '../../middlewares/protect/restrictToUser.middleware'
import { applyPaginationAndSorting } from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'

const router = express.Router({ mergeParams: true })

/* 
chapters/:id/comments (GET - POST)
chapters/:id/comments/:commentId (GET - POST - PATCH - DELETE)
chapters/:id/comments/:commentId/images (POST - DELETE)
chapters/:id/comments/:commentId/replies (GET)
chapters/:id/comments/admin (GET)
chapters/:id/comments/:commentId/admin (GET, PATCH, DELETE)
*/

router
  .route('/')
  .get(
    // read comments of a manga, chapter, and post
    validRequiredParams(),
    applyPaginationAndSorting,
    authController.getCurrentUser,
    commentController.getCommentsByEntityId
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
  validRequiredParams(),
  permissionController.restrictTo('view_all_comments'),
  restrictToUser,
  applyPaginationAndSorting,
  commentController.getCommentsByEntityId
)

router
  .route('/:commentId')
  .get(
    // read a comment or reply
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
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
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    permissionController.restrictTo('edit_comment'),
    validateBodyDto(UpdateCommentDto),
    commentController.updateOwnComment
  )
  .delete(
    // delete a comment or reply
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    permissionController.restrictTo('edit_comment'),
    commentController.deleteOwnComment
  )

// update images of a comment or reply
router
  .route('/:commentId/images')
  .post(
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    permissionController.restrictTo('edit_comment'),
    commentController.doesTheCommentExist,
    commentImageUploader.uploadCommentImages,
    commentImageUploader.resizeCommentImages,
    validateBodyDto(CreateImagesDto),
    commentController.updateCommentBycreateImages
  )
  .delete(
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    permissionController.restrictTo('edit_comment'),
    commentController.doesTheCommentExist,
    validateBodyDto(DeleteCommentImagesDto),
    commentController.updateCommentBydeleteImages
  )

router.get(
  // read replies of a comment or reply
  '/:commentId/replies',
  validRequiredParams([
    { param: 'id', isNumric: true },
    { param: 'commentId', isNumric: true }
  ]),
  applyPaginationAndSorting,
  authController.getCurrentUser,
  commentController.getCommentsByEntityId
)

router.get(
  // read replies of a comment or reply
  '/:commentId/replies/admin',
  authController.authProtect,
  validRequiredParams([
    { param: 'id', isNumric: true },
    { param: 'commentId', isNumric: true }
  ]),
  permissionController.restrictTo('view_all_comments'),
  restrictToUser,
  applyPaginationAndSorting,
  commentController.getCommentsByEntityId
)

router
  .route('/:commentId/admin')
  .get(
    // read a comment by admin
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    permissionController.restrictTo('view_all_comments'),
    restrictToUser,
    commentController.getComment
  )
  .patch(
    // update the status of a comment by admin
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    permissionController.restrictTo('edit_comment'),
    restrictToUser,
    commentController.updateCommentStatusByAdmin
  )
  .delete(
    // delete a comment by admin
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    permissionController.restrictTo('delete_comment'),
    restrictToUser,
    commentController.deleteCommentByAdmin
  )

export default router
