import fs from 'fs'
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
import { FindOptionsWhere, Not } from 'typeorm'
import { DeleteCommentImagesDto } from '../dtos/comment/delete-comment-images.dto'

export class CommentController extends BaseController<Comment, CommentService> {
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

    const io = req.app.get('io')
    io.to(`${newComment.commentableType}_${newComment.commentableId}`).emit(
      'new_comment',
      newComment
    )

    new CreatedResponse(res, newComment).send()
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

    let where: FindOptionsWhere<Comment> | FindOptionsWhere<Comment>[]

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
          status: Not(CommentStatus.deleted)
        },
        {
          id: Number(commentId),
          userId: Not(user.id),
          status: CommentStatus.active
        }
      ]

    const comment = await this.service.findOneBy(where, 'user', 'images')

    new OkResponse(res, comment).send()
  })

  getCommentsByEntityId = catchAsync(async (req, res, next) => {
    const user = req.user
    const { id, commentId } = req.params
    const splitedUrl = req.originalUrl.split('/')
    const type = splitedUrl[3]
    const isAdmin = splitedUrl?.[6] ?? false
    const pagination: PaginationParams = res.locals.pagination

    const [comments, total] = await this.service.findCommentsByEntityId(
      commentId ? Number(commentId) : Number(id),
      user?.id,
      commentId ? CommentableTypes.replies : (type as CommentableTypes),
      pagination,
      !!isAdmin || isAdmin === 'admin'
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
        status: Not(CommentStatus.deleted)
      },
      req.body,
      'images'
    )

    // added and deleted images has its own methods from update request from frontend

    const io = req.app.get('io')
    io.to(
      `${updatedComment.commentableType}_${updatedComment.commentableId}`
    ).emit('comment_update', updatedComment)

    new OkResponse(res, updatedComment).send()
  })

  deleteOwnComment = catchAsync(async (req, res, next) => {
    const { commentId } = req.params
    const userId = Number(req.user?.id)

    const deletedComment = await this.service.findOneAndUpdate(
      { id: Number(commentId), userId },
      { status: CommentStatus.deleted }
    )

    const io = req.app.get('io')
    io.to(
      `${deletedComment.commentableType}_${deletedComment.commentableId}`
    ).emit('comment_delete', {
      commentableId: commentId,
      commentableType: deletedComment.commentableType
    })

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

    const io = req.app.get('io')
    if (
      updatedComment.status === CommentStatus.deleted ||
      updatedComment.status === CommentStatus.hidden
    ) {
      io.to(
        `${updatedComment.commentableType}_${updatedComment.commentableId}`
      ).emit('comment_delete', {
        commentableId: commentId,
        commentableType: updatedComment.commentableType
      })
    } else {
      io.to(
        `${updatedComment.commentableType}_${updatedComment.commentableId}`
      ).emit('comment_update', updatedComment)
    }

    new OkResponse(res, updatedComment).send()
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
      for (let img of item.images) {
        ;(async function (img: string) {
          // delete image file from server
          fs.unlink(`public${img}`, (err) => {
            if (err) console.error('Error deleting image file:', err)
          })
        })(img.imageUrl)
      }

    await this.service.deleteById(Number(commentId))

    const io = req.app.get('io')
    io.to(`${item.commentableType}_${item.commentableId}`).emit(
      'comment_delete',
      {
        commentableId: commentId,
        commentableType: item.commentableType
      }
    )

    res.sendStatus(204)
  })

  updateCommentBycreateImages = catchAsync(async (req, res, next) => {
    const { commentId } = req.params
    const { newImages } = req.body
    const comment = res.locals.comment as Comment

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
      'images'
    )

    const io = req.app.get('io')
    io.to(
      `${updatedComment.commentableType}_${updatedComment.commentableId}`
    ).emit('comment_update', updatedComment)

    new OkResponse(res, updatedComment).send()
  })

  updateCommentBydeleteImages = catchAsync(async (req, res, next) => {
    const { commentId } = req.params
    const { images } = req.body

    await this.commentImageService.deleteImages(
      images as DeleteCommentImagesDto[]
    )

    const updatedComment = await this.service.findOneById(
      Number(commentId),
      'user',
      'images'
    )

    const io = req.app.get('io')
    io.to(
      `${updatedComment.commentableType}_${updatedComment.commentableId}`
    ).emit('comment_update', updatedComment)

    new OkResponse(res, updatedComment).send()
  })
}
