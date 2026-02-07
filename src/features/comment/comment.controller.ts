import fs from 'fs'
import { CommentService } from './comment.service'
import catchAsync from '../../utils/catchAsync'
import { PaginationParams } from '../../common/pagination.params'
import AppError from '../../utils/error/AppError'
import { CommentImageService } from './commentImage.service'
import HttpRequest from '../../common/interfaces/HttpRequest'
import { Response } from 'express'
import { CommentStatus } from './enums/CommentStatus'
import { IComment } from './comment.interface'
import { RepositoryConfig } from '../../core/ports/BaseRepository'
import { Op } from '../../core/constants/Operators'
import { BaseController } from '../../core/controllers/base.controller'
import { CommentableTypes } from './enums/CommentableTypes'
import { OkResponse } from '../../utils/response/OkResponse'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { CreatedResponse } from '../../utils/response/CreateResponse'

export class CommentController extends BaseController<
  IComment,
  CommentService
> {
  constructor(
    commentService: CommentService,
    private readonly commentImageService: CommentImageService
  ) {
    super(commentService)
  }

  create = catchAsync(async (req, res, next) => {
    const { id, commentId } = req.params
    const userId = Number(req.user?.id)
    const type = req.originalUrl.split('/')[3]
    const { content, newImages } = req.body

    const newComment = await this.service.createOne({
      content,
      commentableType: commentId
        ? CommentableTypes.replies
        : (type as CommentableTypes),
      commentableId: commentId ? Number(commentId) : Number(id),
      userId,
      images:
        newImages?.map((image: string) => ({
          imageUrl: image,
          commentId: commentId ? Number(commentId) : Number(id)
        })) || []
    })

    await this.respondAndEmitSocket(req, res, newComment, 'new_comment')
  })

  doesTheCommentExist = catchAsync(async (req, res, next) => {
    const { commentId } = req.params

    const comment = await this.service.findOneById(Number(commentId), 'images')

    if (!comment) return next(new AppError('التعليق غير موجود', 404))

    res.locals.comment = comment
    next()
  })

  getComment = catchAsync(async (req, res, next) => {
    const user = req.user
    const { commentId } = req.params
    const splitedUrl = req.originalUrl.split('/')
    const isAdmin = splitedUrl?.[7] ?? false

    let where:
      | RepositoryConfig['whereOptions']
      | RepositoryConfig['whereOptions'][]

    if (isAdmin)
      where = {
        id: Number(commentId)
      }
    else if (!user?.id)
      where = {
        id: Number(commentId),
        status: CommentStatus.active
      }
    else
      where = [
        {
          id: Number(commentId),
          userId: user.id,
          status: Op.not(CommentStatus.deleted)
        },
        {
          id: Number(commentId),
          userId: Op.not(user.id),
          status: CommentStatus.active
        }
      ]

    const comment = await this.service.findOneBy(
      where,
      'user',
      'images',
      'reactions'
    )

    new OkResponse(res, comment).send()
  })

  getCommentsByEntityId = catchAsync(async (req, res, next) => {
    const user = req.user
    const { id, commentId } = req.params
    const splitedUrl = req.originalUrl.split('/')
    const type = splitedUrl[3]
    const isAdmin = splitedUrl?.[splitedUrl.length - 1]
    const pagination: PaginationParams = res.locals.pagination

    const [comments, total] = await this.service.findCommentsByEntityId(
      commentId ? Number(commentId) : Number(id),
      user?.id,
      commentId ? CommentableTypes.replies : (type as CommentableTypes),
      pagination,
      isAdmin === 'admin'
    )

    if (!comments)
      return next(new AppError(`ID: ${id} لا وجود لتعليق مرتبط بـ`, 404))

    new OkResponseWithMetadata(
      res,
      comments,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  updateOwnComment = catchAsync(async (req, res, next) => {
    const commentId = Number(req.params.commentId)
    const userId = Number(req.user?.id)

    const updatedComment = await this.service.findOneAndUpdate(
      {
        id: commentId,
        userId,
        status: Op.not(CommentStatus.deleted)
      },
      req.body,
      'images',
      'reactions'
    )

    await this.respondAndEmitSocket(req, res, updatedComment, 'comment_update')
  })

  deleteOwnComment = catchAsync(async (req, res, next) => {
    const { commentId } = req.params
    const userId = Number(req.user?.id)

    const deletedComment = await this.service.deleteCommentAndReplies(
      Number(commentId),
      userId
    )

    await this.respondAndEmitSocket(req, res, deletedComment, 'comment_delete')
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

    if (
      updatedComment.status === CommentStatus.deleted ||
      updatedComment.status === CommentStatus.hidden
    ) {
      await this.respondAndEmitSocket(
        req,
        res,
        updatedComment,
        'comment_delete'
      )
    } else {
      await this.respondAndEmitSocket(
        req,
        res,
        updatedComment,
        'comment_update'
      )
    }
  })

  deleteCommentByAdmin = catchAsync(async (req, res, next) => {
    const splitedUrl = req.originalUrl.split('/')
    const isAdmin = splitedUrl[7]
    const { commentId } = req.params

    if (!isAdmin)
      // aditional layer of security
      return next(new AppError(`ليس لديك الصلاحية للقيام بهذا الإجراء`, 403))

    const item = await this.service.findOneBy(
      { id: Number(commentId) },
      'images'
    )

    if (item.images.length)
      item.images.forEach((img) =>
        fs.unlink(`public${img.imageUrl}`, (err) => {
          if (err) console.error('Error deleting image file:', err)
        })
      )

    await this.service.deleteById(Number(commentId))

    await this.respondAndEmitSocket(req, res, item, 'comment_delete')
  })

  updateCommentBycreateImages = catchAsync(async (req, res, next) => {
    const { commentId } = req.params
    const { newImages } = req.body
    const comment = res.locals.comment as IComment

    const allImages = [...comment.images, ...newImages]

    if (allImages.length > 10) {
      newImages.forEach(async (img: string) => {
        // delete image file from server
        fs.unlink(`public${img}`, (err) => {
          if (err) console.error('Error deleting image file:', err)
        })
      })

      return next(new AppError('لا يمكنك تجاوز عشر صور في كل تعليق.', 400))
    }

    await this.commentImageService.insertImages(
      newImages.map((img: string) => ({
        imageUrl: img,
        commentId: Number(commentId)
      }))
    )

    const updatedComment = await this.service.findOneById(
      Number(commentId),
      'user',
      'images',
      'reactions'
    )

    await this.respondAndEmitSocket(req, res, updatedComment, 'comment_update')
  })

  updateCommentBydeleteImages = catchAsync(async (req, res, next) => {
    const { commentId } = req.params
    const { images } = req.body

    if (images) await this.commentImageService.deleteImages(images)

    const updatedComment = await this.service.findOneById(
      Number(commentId),
      'user',
      'images',
      'reactions'
    )

    await this.respondAndEmitSocket(req, res, updatedComment, 'comment_update')
  })

  private respondAndEmitSocket = async (
    req: HttpRequest,
    res: Response,
    comment: IComment,
    eventName: 'new_comment' | 'comment_update' | 'comment_delete'
  ) => {
    // if null that means it's not a reply.
    // if reply, the container will be invalidated by react query.
    const containerComment = await this.service.findCommentById(
      comment.commentableId
    )

    const modifiedComment =
      eventName === 'comment_delete'
        ? {
            commentableId: comment.commentableId,
            commentableType: comment.commentableType,
            containerComment: containerComment
              ? {
                  commentableId: containerComment.commentableId,
                  commentableType: containerComment.commentableType
                }
              : null
          }
        : {
            ...comment,
            containerComment: containerComment
              ? {
                  commentableId: containerComment.commentableId,
                  commentableType: containerComment.commentableType
                }
              : null
          }

    const io = req.app.get('io')
    io.to(`${comment.commentableType}_${comment.commentableId}`).emit(
      eventName,
      modifiedComment
    )

    if (eventName === 'new_comment')
      new CreatedResponse(res, modifiedComment).send()
    else if (eventName === 'comment_delete') res.sendStatus(204)
    else new OkResponse(res, modifiedComment).send()
  }
}
