// import { In, Not } from 'typeorm'
// import { BaseFilterParams } from '../common/filter.params'
// import { PaginationParams } from '../common/pagination.params'
// import { BaseController } from '../core/base.controller'
// import { CommentImage } from '../entities/commentImage.entity'
// import { Reply } from '../entities/reply.entity'
// import { CommentImageService } from '../services/commentImage.service'
// import { ReplyService } from '../services/reply.service'
// import { CommentStatus } from '../types/commentStatus.enum'
// import AppError from '../utils/appError.class'
// import catchAsync from '../utils/catchAsync'
// import {
//   CreatedResponse,
//   OkResponse,
//   OkResponseWithMetadata
// } from '../utils/successfulResponse.class'

// export class ReplyController extends BaseController<Reply, ReplyService> {
//   constructor(
//     replyService: ReplyService,
//     private readonly commentImageService: CommentImageService
//   ) {
//     super(replyService)
//   }

//   getCommentReplies = catchAsync(async (req, res, next) => {
//     const splitedUrl = req.originalUrl.split('/')
//     const isAdmin = splitedUrl?.[8] ?? false
//     const pagination: PaginationParams = res.locals.pagination
//     const commentId = Number(req.params.commentId)

//     const [replies, total] = await this.service.findRepliesByCommentId(
//       commentId,
//       pagination,
//       !!isAdmin || isAdmin === 'admin'
//     )

//     const commentsImages = await this.commentImageService.findManyBy({
//       commentId: In(replies.map((c) => c.id))
//     })

//     if (!replies)
//       return next(new AppError(`ID: ${commentId} لا وجود لتعليق مرتبط بـ`, 404))

//     const commentsWithImages = replies.map((comment) => ({
//       ...comment,
//       images: commentsImages.filter((image) => image.commentId === comment.id)
//     }))

//     new OkResponseWithMetadata(
//       res,
//       commentsWithImages,
//       pagination.offset,
//       pagination.limit,
//       total
//     ).send()
//   })

//   create = catchAsync(async (req, res, next) => {
//     const userId = Number(req.user?.id)
//     const commentId = Number(req.params.commentId)
//     const { content, newImages } = req.body

//     const newReply = await this.service.createOne({
//       content,
//       commentId,
//       userId
//     })

//     let newReplyImages: CommentImage[] = []

//     if (newImages && newImages.length)
//       newReplyImages = await this.commentImageService.createMany(
//         newImages?.map((image: string) => ({
//           imageUrl: image,
//           commentId: newReply.id
//         })) || []
//       )

//     const newReplyWithImages = {
//       ...newReply,
//       images: newReplyImages
//     }

//     const io = req.app.get('io')
//     io.to(`comment_${commentId}`).emit('new_reply', newReplyWithImages)

//     new CreatedResponse(res, newReplyWithImages).send()
//   })

//   updateOwnReply = catchAsync(async (req, res, next) => {
//     const replyId = Number(req.params.replyId)
//     const commentId = Number(req.params.commentId)
//     const userId = Number(req.user?.id)
//     const { images, newImages, ...data } = req.body

//     const reply = await this.service.findOneAndUpdate(
//       { id: replyId, commentId, userId, status: Not(CommentStatus.deleted) },
//       data
//     )

//     const updatedReply = { ...reply, images: updatedImages }

//     const io = req.app.get('io')
//     io.to(`comment_${commentId}`).emit('reply_updated', updatedReply)

//     new OkResponse(res, updatedReply).send()
//   })

//   deleteOwnReply = catchAsync(async (req, res, next) => {
//     const replyId = Number(req.params.replyId)
//     const commentId = Number(req.params.commentId)
//     const userId = Number(req.user?.id)

//     await this.service.findOneAndUpdate(
//       { id: replyId, commentId, userId, status: Not(CommentStatus.deleted) },
//       { status: CommentStatus.deleted }
//     )

//     const io = req.app.get('io')
//     io.to(`comment_${commentId}`).emit('reply_deleted', {
//       commentId,
//       replyId
//     })

//     res.sendStatus(204)
//   })

//   updateReplyStatusByAdmin = catchAsync(async (req, res, next) => {
//     const splitedUrl = req.originalUrl.split('/')
//     const isAdmin = splitedUrl[9]
//     const replyId = Number(req.params.replyId)
//     const commentId = Number(req.params.commentId)
//     const { status } = req.body

//     if (!isAdmin)
//       // aditional layer of security
//       return next(new AppError(`ليس لديك الصلاحية للقيام بهذا الإجراء`, 403))

//     const commentStatus = Object.values(CommentStatus)
//     if (!commentStatus.includes(status))
//       return next(
//         new AppError(
//           `الحالة يجب أن تكون واحدة من: ${commentStatus.join(', ')}`,
//           400
//         )
//       )

//     const updatedReply = await this.service.updateReplyStatusByAdmin(
//       Number(replyId),
//       status
//     )

//     const io = req.app.get('io')
//     if (
//       updatedReply.status === CommentStatus.deleted ||
//       updatedReply.status === CommentStatus.hidden
//     ) {
//       io.to(`comment_${commentId}`).emit('reply_deleted', {
//         commentId,
//         replyId
//       })
//     } else {
//       io.to(`comment_${commentId}`).emit('reply_updated', updatedReply)
//     }

//     new OkResponse(res, updatedReply).send()
//   })

//   deleteReplyByAdmin = catchAsync(async (req, res, next) => {
//     const splitedUrl = req.originalUrl.split('/')
//     const isAdmin = splitedUrl[9]
//     const { replyId, commentId } = req.params

//     if (!isAdmin)
//       // aditional layer of security
//       return next(new AppError(`ليس لديك الصلاحية للقيام بهذا الإجراء`, 403))

//     await this.service.deleteById(Number(replyId))

//     const io = req.app.get('io')
//     io.to(`comment_${commentId}`).emit('reply_deleted', {
//       commentId,
//       replyId
//     })

//     res.sendStatus(204)
//   })
// }
