import { BaseController } from '../core/base.controller'
import { CommentImage, CommentTypes } from '../entities/commentImage.entity'
import { Reply } from '../entities/reply.entity'
import { CommentImageService } from '../services/commentImage.service'
import { ReplyService } from '../services/reply.service'
import AppError from '../utils/appError.class'
import catchAsync from '../utils/catchAsync'
import { CreatedResponse } from '../utils/successfulResponse.class'

export class ReplyController extends BaseController<Reply, ReplyService> {
  constructor(
    replyService: ReplyService,
    private readonly commentImageService: CommentImageService
  ) {
    super(replyService)
  }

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
}
