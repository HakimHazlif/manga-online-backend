import { Comment } from '../entities/comment.entity'
import { CommentService } from '../services/comment.service'
import { BaseController } from '../core/base.controller'
import catchAsync from '../utils/catchAsync'
import { PaginationParams } from '../common/pagination.params'
import AppError from '../utils/appError.class'
import {
  CreatedResponse,
  OkResponse,
  OkResponseWithMetadata
} from '../utils/successfulResponse.class'
import { CommentableTypes } from '../types/commentableTypes.enum'
import { CommentStatus } from '../types/commentStatus.enum'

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

    // sanitize contnet field from XSS malicious. I need to ensure first what are specific tags and attributes I will use
    /*
      const cleanContent = DOMPurify.sanitize(data.content, {
        ALLOWED_TAGS: ["b", "i", "u", "a", "img"],
        ALLOWED_ATTR: ["href", "src", "alt", "title"],
      });
    */

    const data: Partial<Comment> = {
      content,
      commentableType: type as CommentableTypes,
      commentableId: Number(id),
      userId
    }

    const newComment = await this.service.createOne(data)

    new CreatedResponse(res, newComment).send()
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

    new OkResponseWithMetadata(
      res,
      comments,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  updateOwnComment = catchAsync(async (req, res, next) => {
    const type = req.originalUrl.split('/')[3] as CommentableTypes
    const { commentId } = req.params
    const commentableId = req.params.id
    const userId = Number(req.user?.id)
    const data: Partial<Comment> = req.body as Partial<Comment>

    // sanitize contnet field from XSS malicious
    /*
      const cleanContent = DOMPurify.sanitize(data.content, {
        ALLOWED_TAGS: ["b", "i", "u", "a", "img"],
        ALLOWED_ATTR: ["href", "src", "alt", "title"],
      });
    */

    const updatedComment = await this.service.updateOwnComment(
      Number(userId),
      Number(commentId),
      Number(commentableId),
      type,
      data
    )

    new OkResponse(res, updatedComment).send()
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

    new OkResponse(res, updatedComment).send()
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
