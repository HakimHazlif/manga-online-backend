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
import { CommentImageService } from '../services/commentImage.service'
import { In } from 'typeorm'
import { CommentTypes } from '../entities/commentImage.entity'

export class CommentController extends BaseController<Comment, CommentService> {
  constructor(
    commentService: CommentService,
    private readonly commentImageService: CommentImageService
  ) {
    super(commentService)
  }

  create = catchAsync(async (req, res, next) => {
    const type = req.originalUrl.split('/')[3]
    const userId = Number(req.user?.id)
    const id = req.params.id
    const { content, images } = req.body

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
    const newCommentImages = await this.service.createMany(images || [])

    new CreatedResponse(res, {
      ...newComment,
      images: newCommentImages || []
    }).send()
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

    const commentsImages = await this.commentImageService.findManyBy({
      commentId: In(comments.map((c) => c.id)),
      commentType: CommentTypes.COMMENT
    })

    if (!comments)
      return next(new AppError(`ID: ${id} لا وجود لتعليق مرتبط بـ`, 404))

    const commentsWithImages = comments.map((comment) => ({
      ...comment,
      images: commentsImages.filter((image) => image.commentId === comment.id)
    }))

    new OkResponseWithMetadata(
      res,
      commentsWithImages,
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
    const data: Partial<Comment> = req.body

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
        new AppError(
          `الحالة يجب أن تكون واحدة من: ${commentStatus.join(', ')}`,
          400
        )
      )

    if (!isAdmin)
      // aditional layer of security
      return next(new AppError(`ليس لديك الصلاحية للقيام بهذا الإجراء`, 403))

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
      return next(new AppError(`ليس لديك الصلاحية للقيام بهذا الإجراء`, 403))

    await this.service.deleteById(Number(commentId))

    res.sendStatus(204)
  })
}
