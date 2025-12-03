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
import { In, Not } from 'typeorm'
import { CommentImage, CommentTypes } from '../entities/commentImage.entity'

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
    const { content, newImages } = req.body

    if (!content.trim()) return next(new AppError('Content is required', 400))

    const commentData: Partial<Comment> = {
      content,
      commentableType: type as CommentableTypes,
      commentableId: Number(id),
      userId
    }
    const newComment = await this.service.createOne(commentData)

    let newCommentImages: CommentImage[] = []

    if (newImages && newImages.length)
      newCommentImages = await this.commentImageService.createMany(
        newImages.map((image: string) => ({
          imageUrl: image,
          commentType: CommentTypes.COMMENT,
          commentId: newComment.id
        }))
      )

    const newCommentWithImages = {
      ...newComment,
      images: newCommentImages
    }

    const io = req.app.get('io')
    io.to(`${type}_${id}`).emit('new_comment', newCommentWithImages)

    new CreatedResponse(res, newCommentWithImages).send()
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
    const commentId = Number(req.params.commentId)
    const commentableId = Number(req.params.id)
    const userId = Number(req.user?.id)
    const { images, newImages, ...data } = req.body

    const comment = await this.service.findOneAndUpdate(
      {
        id: commentId,
        userId,
        commentableId,
        commentableType: type,
        status: Not(CommentStatus.deleted)
      },
      data
    )

    const updatedImages = await this.commentImageService.udpateImages(
      images,
      newImages,
      Number(commentId),
      CommentTypes.COMMENT
    )

    const updatedComment = { ...comment, images: updatedImages }

    const io = req.app.get('io')
    io.to(`${type}_${commentableId}`).emit('comment_updated', updatedComment)

    new OkResponse(res, updatedComment).send()
  })

  deleteOwnComment = catchAsync(async (req, res, next) => {
    const type = req.originalUrl.split('/')[3] as CommentableTypes
    const { commentId } = req.params
    const commentableId = Number(req.params.id)
    const userId = Number(req.user?.id)

    await this.service.findOneAndUpdate(
      { id: Number(commentId), userId, commentableId, commentableType: type },
      { status: CommentStatus.deleted }
    )

    const io = req.app.get('io')
    io.to(`${type}_${commentableId}`).emit('comment_deleted', {
      commentableId: commentId,
      commentableType: type
    })

    res.sendStatus(204)
  })

  updateCommentStatusByAdmin = catchAsync(async (req, res, next) => {
    const splitedUrl = req.originalUrl.split('/')
    const type = req.originalUrl.split('/')[3] as CommentableTypes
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

    const io = req.app.get('io')
    if (
      updatedComment.status === CommentStatus.deleted ||
      updatedComment.status === CommentStatus.hidden
    ) {
      io.to(`${type}_${commentId}`).emit('comment_deleted', {
        commentableId: commentId,
        commentableType: type
      })
    } else {
      io.to(`${type}_${commentId}`).emit('comment_updated', updatedComment)
    }

    new OkResponse(res, updatedComment).send()
  })

  deleteCommentByAdmin = catchAsync(async (req, res, next) => {
    const splitedUrl = req.originalUrl.split('/')
    const type = req.originalUrl.split('/')[3] as CommentableTypes
    const isAdmin = splitedUrl[7]
    const { commentId } = req.params

    if (!isAdmin)
      // aditional layer of security
      return next(new AppError(`ليس لديك الصلاحية للقيام بهذا الإجراء`, 403))

    await this.service.deleteById(Number(commentId))

    const io = req.app.get('io')
    io.to(`${type}_${commentId}`).emit('comment_deleted', {
      commentableId: commentId,
      commentableType: type
    })

    res.sendStatus(204)
  })
}
