// import express from 'express'
// import {
//   authController,
//   commentImageUploader,
//   permissionsController,
//   replyController
// } from '../config/instances'
// import {
//   validateBodyDto,
//   validRequiredParams
// } from '../middlewares/request.middleware'
// import { CreateCommentDto } from '../dtos/comment/create-comment.dto'
// import { setPaginationSortation } from '../middlewares/query.middleware'
// import { restrictToUser } from '../middlewares/protect.middleware'
// import { UpdateCommentDto } from '../dtos/comment/update-comment.dto'

// const router = express.Router({ mergeParams: true })

// const requiredParams = [
//   { param: 'id', isNumric: true },
//   { param: 'commentId', isNumric: true }
// ]

// const requiredParamsWithReplyId = [
//   ...requiredParams,
//   { param: 'replyId', isNumric: true }
// ]

// router
//   .route('/')
//   .get(
//     validRequiredParams(requiredParams),
//     setPaginationSortation,
//     replyController.getCommentReplies
//   )
//   .post(
//     authController.authProtect,
//     permissionsController.restrictTo('add_comment'),
//     validRequiredParams(requiredParams),
//     commentImageUploader.uploadCommentImages,
//     commentImageUploader.resizeCommentImages,
//     validateBodyDto(CreateCommentDto),
//     replyController.create
//   )

// router
//   .route('/:replyId')
//   .patch(
//     authController.authProtect,
//     validRequiredParams(requiredParamsWithReplyId),
//     validateBodyDto(UpdateCommentDto),
//     permissionsController.restrictTo('edit_comment'),
//     commentImageUploader.uploadCommentImages,
//     commentImageUploader.resizeCommentImages,
//     replyController.updateOwnReply
//   )
//   .delete(
//     authController.authProtect,
//     validRequiredParams(requiredParamsWithReplyId),
//     permissionsController.restrictTo('edit_comment'),
//     replyController.deleteOwnReply
//   )

// router
//   .route('/admin')
//   .get(
//     authController.authProtect,
//     validRequiredParams(requiredParams),
//     permissionsController.restrictTo('view_all_comments'),
//     restrictToUser,
//     setPaginationSortation,
//     replyController.getCommentReplies
//   )

// router
//   .route('/:replyId/admin')
//   .patch(
//     authController.authProtect,
//     validRequiredParams(requiredParamsWithReplyId),
//     permissionsController.restrictTo('edit_comment'),
//     restrictToUser,
//     replyController.updateReplyStatusByAdmin
//   )
//   .delete(
//     authController.authProtect,
//     validRequiredParams(requiredParamsWithReplyId),
//     permissionsController.restrictTo('delete_comment'),
//     restrictToUser,
//     replyController.deleteReplyByAdmin
//   )

// export default router
