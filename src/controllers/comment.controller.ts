import { Comment } from '../entities/comment.entity'
import { CommentService } from '../services/comment.service'
import { BaseController } from '../core/base.controller'
import catchAsync from '../utils/catchAsync'
import { CommentableTypes, CommentStatus } from '../types/review-comment.type'
import { PaginationParams } from '../common/pagination.params'
import AppError from '../utils/appError.class'
import { Response, NextFunction } from 'express'
import RequestHttp from '../types/request.types'

export class CommentController extends BaseController<Comment, CommentService> {
  constructor(commentService: CommentService) {
    super(commentService)
  }

  create = catchAsync(async (req, res, next) => {
    const type = req.originalUrl.split('/')[3]
    const userId = Number(req.user?.id)
    const id = req.params.id
    const { content } = req.body

    if (!content.trim()) return next(new AppError('Content is required', 400))

    const data: Partial<Comment> = {
      content,
      commentableType: type as CommentableTypes,
      commentableId: Number(id),
      userId
    }

    const newComment = await this.service.createOne(data)

    res.status(201).json({
      status: 'success',
      data: newComment
    })
  })

  getCommentsByEntityId = catchAsync(async (req, res, next) => {
    const { id } = req.params
    const splitedUrl = req.originalUrl.split('/')
    const type = splitedUrl[3]
    const isAdmin = splitedUrl?.[6] ?? false
    const pagination: PaginationParams = res.locals.pagination

    const [comments, total] = await this.service.findCommentsByEntityId(
      Number(id),
      type as CommentableTypes,
      pagination,
      !!isAdmin || isAdmin === 'admin'
    )

    if (!comments)
      return next(new AppError(`No comments found for the ID ${id}`, 404))

    res.status(200).json({
      status: 'success',
      data: comments,
      metadata: {
        page: pagination.offset === 0 ? 1 : pagination.offset / 11,
        resultsNumber: comments?.length || 0,
        pages: Math.ceil(total / 10),
        total
      }
    })
  })

  updateOwnComment = catchAsync(async (req, res, next) => {
    const type = req.originalUrl.split('/')[3] as CommentableTypes
    const { commentId } = req.params
    const commentableId = req.params.id
    const userId = Number(req.user?.id)
    const data: Partial<Comment> = req.sanitizedBody as Partial<Comment>

    if (data['content'] && !data.content.trim())
      return next(new AppError(`You can't leave content empty`, 400))
    if (data.status && !Object.values(CommentStatus).includes(data.status))
      return next(new AppError('Invalid status', 400))

    const updatedComment = await this.service.updateOwnComment(
      Number(userId),
      Number(commentId),
      Number(commentableId),
      type,
      { content: data.content, status: data.status }
    )

    res.status(200).json({
      status: 'success',
      data: updatedComment
    })
  })

  deleteOwnComment = catchAsync(async (req, res, next) => {
    const type = req.originalUrl.split('/')[3] as CommentableTypes
    const { commentId } = req.params
    const commentableId = req.params.id
    const userId = Number(req.user?.id)

    await this.service.updateOwnComment(
      Number(userId),
      Number(commentId),
      Number(commentableId),
      type as CommentableTypes,
      { status: CommentStatus.deleted },
      true
    )

    res.sendStatus(204)
  })

  updateCommentStatusByAdmin = catchAsync(async (req, res, next) => {
    const splitedUrl = req.originalUrl.split('/')
    const isAdmin = splitedUrl[7]
    const { commentId } = req.params
    const { status } = req.body

    const commentStatus = Object.values(CommentStatus)
    if (!commentStatus.includes(status))
      return next(
        new AppError(`Status must be one of: ${commentStatus.join(', ')}`, 400)
      )

    if (!isAdmin)
      // aditional layer of security
      return next(
        new AppError(`You don't have a permission for this action`, 403)
      )

    const updatedComment = await this.service.updateCommentStatusByAdmin(
      Number(commentId),
      status
    )

    res.status(200).json({
      status: 'success',
      data: updatedComment
    })
  })

  deleteCommentByAdmin = catchAsync(async (req, res, next) => {
    const splitedUrl = req.originalUrl.split('/')
    const isAdmin = splitedUrl[7]
    const { commentId } = req.params

    if (!isAdmin)
      // aditional layer of security
      return next(
        new AppError(`You don't have a permission for this action`, 403)
      )

    await this.service.deleteById(Number(commentId))

    res.sendStatus(204)
  })
}

// export const getReviewCommments = catchAsync(async (req, res, next) => {
//   const { id } = req.params

//   const [comments] = await pool.query<RowDataPacket[]>(
//     `
//       SELECT
//         comments.id,
//         comments.comment,
//         comments.likes,
//         comments.has_spoiler,
//         comments.review_id,
//         comments.created_at,
//         comments.updated_at,
//         users.id AS user_id,
//         users.username,
//         users.avatar
//       FROM comments
//       JOIN users ON comments.user_id = users.id
//       WHERE review_id = ?
//       LIMIT 10 OFFSET 0
//     `,
//     [id]
//   )

//   if (!comments || (Array.isArray(comments) && comments.length === 0))
//     return next(new AppError(`لا يوجد تعليقات خاصة بالفصل ${id}`, 404))

//   // const modifiedComments = comments.map((el) => ({
//   //   ...el,
//   //   user: {
//   //     id: el.user_id,
//   //     username: el.username,
//   //     avatar: el.avatar
//   //   }
//   // })) as Comment[]

//   res.status(200).json({
//     status: 'success',
//     data: modifiedComments
//   })
// })

// export const createComment = catchAsync(async (req, res, next) => {
//   const type = req.originalUrl.split('/')[3]
//   const user_id = Number(req.user?.id)
//   const id = req.params.id
//   const commentId = req.params.commentId
//   const { content, has_spoiler } = req.body

//   const data: RequestBody = {
//     content,
//     has_spoiler: has_spoiler ?? 0,
//     commentable_type: type,
//     user_id
//   }
//   if (commentId) data.parent_id = Number(commentId)
//   else data.commentable_id = Number(id)

//   const newComment = await Comment.create(data)

//   if (!newComment) return next(new AppError('Add comment failed', 401))

//   res.status(200).json({
//     status: 'success',
//     data: newComment
//   })
// })
// }
