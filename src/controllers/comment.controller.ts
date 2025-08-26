import { Comment } from '../entities/comment.entity'
import { CommentService } from '../services/comment.service'
import { BaseController } from '../core/base.controller'
import catchAsync from '../utils/catchAsync'
import { CommentableTypes } from '../types/review-comment.type'
import { PaginationParams } from '../common/pagination.params'
import AppError from '../utils/appError.class'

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

  getCommentsByMergedId = catchAsync(async (req, res, next) => {
    const { id } = req.params
    const type = req.originalUrl.split('/')[3]
    const pagination: PaginationParams = res.locals.pagination

    if (!Object.values(CommentableTypes).includes(type as CommentableTypes))
      return next(new AppError('Invalid commentable type', 400))

    const [comments, total] = await this.service.getCommentsByMergedId(
      Number(id),
      type as CommentableTypes,
      pagination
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
