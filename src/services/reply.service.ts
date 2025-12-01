import { Repository } from 'typeorm'
import { BaseService } from '../core/base.service'
import { Reply } from '../entities/reply.entity'
import { CommentStatus } from '../types/commentStatus.enum'
import AppError from '../utils/appError.class'

export class ReplyService extends BaseService<Reply> {
  constructor(replyRepository: Repository<Reply>) {
    super(replyRepository, 'reply')
  }

  async updateReplyStatusByAdmin(
    replyId: number,
    newStatus: CommentStatus
  ): Promise<Reply> {
    const reply = await this.repository.findOne({
      where: {
        id: replyId
      }
    })

    if (!reply) throw new AppError('حدث خطأ في تحويل حالة التعليق!', 404)

    if (reply && !this.isValidStatusTransition(reply.status, newStatus))
      throw new AppError('حدث خطأ في تحويل حالة التعليق!', 404)

    const updatedReply = Object.assign(reply, { status: newStatus })

    return await this.repository.save(updatedReply)
  }

  private isValidStatusTransition(
    currentStatus: CommentStatus,
    newStatus: CommentStatus
  ): boolean {
    const statusOrder = [
      CommentStatus.active,
      CommentStatus.hidden,
      CommentStatus.deleted
    ]

    return statusOrder.indexOf(currentStatus) <= statusOrder.indexOf(newStatus)
  }
}
