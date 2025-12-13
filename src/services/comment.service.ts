import { BaseService } from '../core/base.service'
import { DeepPartial, EntityTarget, Not, Repository } from 'typeorm'
import { Comment } from '../entities/comment.entity'
import { PaginationParams } from '../common/pagination.params'
import AppError from '../utils/appError.class'
import { CommentableTypes } from '../types/commentableTypes.enum'
import { CommentStatus } from '../types/commentStatus.enum'

export class CommentService extends BaseService<Comment> {
  constructor(entity: EntityTarget<Comment>) {
    super(entity, 'comment')
  }

  async findCommentsByEntityId(
    id: number,
    currentUserId: number | undefined,
    commentableType: CommentableTypes,
    pagination: PaginationParams,
    isAllComment: boolean = false
  ): Promise<[Comment[], number]> {
    const where: {
      commentableId: number
      commentableType: CommentableTypes
    } = {
      commentableId: id,
      commentableType
    }

    const queryBuilder = this.repository
      .createQueryBuilder('comment')
      .leftJoin('comment.user', 'user')
      .leftJoin('comment.images', 'images')
      .select([
        'comment',
        'user.id',
        'user.username',
        'user.avatar',
        'user.providerId',
        'images'
      ])
      .where(where)

    if (!isAllComment) {
      if (!currentUserId) queryBuilder.andWhere(`comment.status = "active"`)
      else
        queryBuilder.andWhere(
          `
          (
            (comment.userId = :userId AND comment.status != "deleted")
            OR
            (comment.userId != :userId AND comment.status = "active")
          )
        `,
          { userId: currentUserId }
        )
    }

    queryBuilder
      .orderBy('comment.createdAt', 'DESC')
      .skip(pagination.offset)
      .take(pagination.limit)

    const [comments, total] = await queryBuilder.getManyAndCount()

    const commentIds = comments.map((c) => c.id)

    const repliesCountRaw = await this.repository
      .createQueryBuilder('reply')
      .select('reply.commentableId', 'commentId')
      .addSelect('COUNT(reply.id)', 'count')
      .where(
        'reply.commentableType = :commentableType AND reply.commentableId IN (:...commentIds)',
        {
          commentableType: CommentableTypes.replies,
          commentIds
        }
      )
      .groupBy('reply.commentableId')
      .getRawMany()

    const repliesCountMap: Record<number, number> = {}
    repliesCountRaw.forEach((r) => {
      repliesCountMap[r.commentId] = parseInt(r.count, 10)
    })

    const commentsWithRepliesCount = comments.map((comment) => ({
      ...comment,
      repliesCount: repliesCountMap[comment.id] || 0
    }))

    return [commentsWithRepliesCount, total]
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

    if (!comment) throw new AppError('حدث خطأ في تحويل حالة التعليق!', 404)

    if (comment && !this.isValidStatusTransition(comment.status, newStatus))
      throw new AppError('حدث خطأ في تحويل حالة التعليق!', 404)

    const updateComment = Object.assign(comment, { status: newStatus })

    return await this.repository.save(updateComment)
  }

  private isValidStatusTransition(
    currentStatus: CommentStatus,
    newStatus: CommentStatus
  ): boolean {
    if (currentStatus === CommentStatus.deleted) return false

    return true
  }
}
