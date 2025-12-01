import { In, Not } from 'typeorm'
import { BaseFilterParams } from '../common/filter.params'
import { PaginationParams } from '../common/pagination.params'
import { BaseController } from '../core/base.controller'
import { CommentImage, CommentTypes } from '../entities/commentImage.entity'
import { Reply } from '../entities/reply.entity'
import { CommentImageService } from '../services/commentImage.service'
import { ReplyService } from '../services/reply.service'
import { CommentStatus } from '../types/commentStatus.enum'
import AppError from '../utils/appError.class'
import catchAsync from '../utils/catchAsync'
import {
  CreatedResponse,
  OkResponse,
  OkResponseWithMetadata
} from '../utils/successfulResponse.class'

export class ReplyController extends BaseController<Reply, ReplyService> {
  constructor(
    replyService: ReplyService,
    private readonly commentImageService: CommentImageService
  ) {
    super(replyService)
  }

  getCommentReplies = catchAsync(async (req, res, next) => {
    const splitedUrl = req.originalUrl.split('/')
    const isAdmin = splitedUrl?.[8] ?? false
    const pagination: PaginationParams = res.locals.pagination
    const commentId = Number(req.params.commentId)

    let filter: BaseFilterParams = { commentId }
    if (isAdmin !== 'admin') filter.status = CommentStatus.active

    const [replies, total] = await this.service.findAll(filter, pagination)

    const commentsImages = await this.commentImageService.findManyBy({
      commentId: In(replies.map((c) => c.id)),
      commentType: CommentTypes.REPLY
    })

    if (!replies)
      return next(new AppError(`ID: ${commentId} لا وجود لتعليق مرتبط بـ`, 404))

    const commentsWithImages = replies.map((comment) => ({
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

  create = catchAsync(async (req, res, next) => {
    const userId = Number(req.user?.id)
    const commentId = Number(req.params.commentId)
    const { content, newImages } = req.body

    if (!content.trim()) return next(new AppError('Content is required', 400))

    const newReply = await this.service.createOne({
      content,
      commentId,
      userId
    })

    const newReplyImages: CommentImage[] =
      await this.commentImageService.createMany(
        newImages?.map((image: string) => ({
          imageUrl: image,
          commentType: CommentTypes.REPLY,
          commentId: newReply.id
        })) || []
      )

    const newReplyWithImages = {
      ...newReply,
      images: newReplyImages || []
    }

    const io = req.app.get('io')
    io.to(`comment_${commentId}`).emit('new_reply', newReplyWithImages)

    new CreatedResponse(res, newReplyWithImages).send()
  })

  updateOwnReply = catchAsync(async (req, res, next) => {
    const replyId = Number(req.params.replyId)
    const commentId = Number(req.params.commentId)
    const userId = Number(req.user?.id)
    const { images, newImages, ...data } = req.body

    const reply = await this.service.findOneAndUpdate(
      { id: replyId, commentId, userId, status: Not(CommentStatus.deleted) },
      data
    )

    const updatedImages = await this.commentImageService.udpateImages(
      images,
      newImages,
      replyId,
      CommentTypes.REPLY
    )

    const updatedReply = { ...reply, images: updatedImages }

    const io = req.app.get('io')
    io.to(`comment_${commentId}`).emit('reply_updated', updatedReply)

    new OkResponse(res, updatedReply).send()
  })

  deleteOwnReply = catchAsync(async (req, res, next) => {
    const replyId = Number(req.params.replyId)
    const commentId = Number(req.params.commentId)
    const userId = Number(req.user?.id)

    await this.service.findOneAndUpdate(
      { id: replyId, commentId, userId, status: Not(CommentStatus.deleted) },
      { status: CommentStatus.deleted }
    )

    const io = req.app.get('io')
    io.to(`comment_${commentId}`).emit('reply_deleted', {
      replyId
    })

    res.sendStatus(204)
  })
}
