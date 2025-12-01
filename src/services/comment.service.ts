import { BaseService } from '../core/base.service'
import { DeepPartial, Not, Repository } from 'typeorm'
import { Comment } from '../entities/comment.entity'
import { PaginationParams } from '../common/pagination.params'
import AppError from '../utils/appError.class'
import { CommentableTypes } from '../types/commentableTypes.enum'
import { CommentStatus } from '../types/commentStatus.enum'

export class CommentService extends BaseService<Comment> {
  constructor(commentRepository: Repository<Comment>) {
    super(commentRepository, 'comment')
  }

  async findCommentsByEntityId(
    id: number,
    commentableType: CommentableTypes,
    pagination: PaginationParams,
    isAllComment: boolean = false
  ): Promise<[Comment[], number]> {
    const where: {
      commentableId: number
      commentableType: CommentableTypes
      status?: CommentStatus
    } = {
      commentableId: id,
      commentableType,
      status: CommentStatus.active
    }
    if (isAllComment) delete where.status

    let [comments, total] = await this.repository
      .createQueryBuilder('comment')
      .leftJoin('comment.user', 'user')
      .loadRelationCountAndMap('comment.repliesCount', 'comment.replies')
      .select([
        'comment',
        'user.id',
        'user.username',
        'user.avatar',
        'user.providerId'
      ])
      .where(where)
      .orderBy('comment.createdAt', 'DESC')
      .skip(pagination.offset)
      .take(10)
      .getManyAndCount()

    if (!comments) return [[], 0]

    return [comments, total]
  }

  async updateOwnComment(
    userId: number,
    commentId: number,
    commentableId: number,
    commentableType: CommentableTypes,
    commentData: DeepPartial<Comment>,
    isDelete: boolean = false
  ): Promise<Comment> {
    const comment = await this.repository.findOne({
      where: {
        id: commentId,
        userId,
        commentableId,
        commentableType,
        status: Not(CommentStatus.deleted)
      }
    })

    if (!comment)
      throw new AppError(
        `You are not authorized to ${isDelete ? 'delete' : 'update'} this comment`,
        403
      )

    const updatedComment = Object.assign(comment, commentData)
    return await this.repository.save(updatedComment)
  }

  async updateCommentStatusByAdmin(
    commentId: number,
    newStatus: CommentStatus
  ): Promise<Comment> {
    const comment = await this.repository.findOne({
      where: {
        id: commentId
      }
    })

    if (!comment) throw new AppError('Wrong comment status transition!', 404)

    if (comment && !this.isValidStatusTransition(comment.status, newStatus))
      throw new AppError('Wrong comment status transition!', 404)

    const updateComment = Object.assign(comment, { status: newStatus })

    return await this.repository.save(updateComment)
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
