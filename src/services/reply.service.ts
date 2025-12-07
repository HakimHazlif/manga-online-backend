// import { Repository } from 'typeorm'
// import { BaseService } from '../core/base.service'
// import { Reply } from '../entities/reply.entity'
// import { CommentStatus } from '../types/commentStatus.enum'
// import AppError from '../utils/appError.class'
// import { PaginationParams } from '../common/pagination.params'

// export class ReplyService extends BaseService<Reply> {
//   constructor(replyRepository: Repository<Reply>) {
//     super(replyRepository, 'reply')
//   }

//   async findRepliesByCommentId(
//     id: number,
//     pagination: PaginationParams,
//     isAllReplies: boolean = false
//   ): Promise<[Reply[], number]> {
//     const where: {
//       commentId: number
//       status?: CommentStatus
//     } = {
//       commentId: id,
//       status: CommentStatus.active
//     }
//     if (isAllReplies) delete where.status

//     let [replies, total] = await this.repository
//       .createQueryBuilder('reply')
//       .leftJoin('reply.user', 'user')
//       .select([
//         'reply',
//         'user.id',
//         'user.username',
//         'user.avatar',
//         'user.providerId'
//       ])
//       .where(where)
//       .orderBy('reply.createdAt', 'ASC')
//       .skip(pagination.offset)
//       .take(10)
//       .getManyAndCount()

//     if (!replies) return [[], 0]

//     return [replies, total]
//   }

//   async updateReplyStatusByAdmin(
//     replyId: number,
//     newStatus: CommentStatus
//   ): Promise<Reply> {
//     const reply = await this.repository.findOne({
//       where: {
//         id: replyId
//       }
//     })

//     if (!reply) throw new AppError('حدث خطأ في تحويل حالة التعليق!', 404)

//     if (reply && !this.isValidStatusTransition(reply.status, newStatus))
//       throw new AppError('حدث خطأ في تحويل حالة التعليق!', 404)

//     const updatedReply = Object.assign(reply, { status: newStatus })

//     return await this.repository.save(updatedReply)
//   }

//   private isValidStatusTransition(
//     currentStatus: CommentStatus,
//     newStatus: CommentStatus
//   ): boolean {
//     const statusOrder = [
//       CommentStatus.active,
//       CommentStatus.hidden,
//       CommentStatus.deleted
//     ]

//     return statusOrder.indexOf(currentStatus) <= statusOrder.indexOf(newStatus)
//   }
// }
