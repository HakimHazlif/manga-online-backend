import { BaseController } from '../core/base.controller'
import { Reply } from '../entities/reply.entity'
import { CommentImageService } from '../services/commentImage.service'
import { ReplyService } from '../services/reply.service'

export class ReplyController extends BaseController<Reply, ReplyService> {
  constructor(
    replyService: ReplyService,
    private readonly commentImageService: CommentImageService
  ) {
    super(replyService)
  }
}
