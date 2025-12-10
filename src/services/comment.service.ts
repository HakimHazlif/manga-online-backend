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
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(reply.id)', 'count')
          .from(Comment, 'reply')
          .where('reply.commentableType = :commentableType', {
            commentableType: CommentableTypes.replies
          })
          .andWhere('reply.commentableId = comment.id')
      }, 'comment_repliesCount')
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
      .take(10)

    const { entities, raw } = await queryBuilder.getRawAndEntities()

    const total = await queryBuilder.getCount()

    const comments = entities.map((comment, index) => ({
      ...comment,
      repliesCount: parseInt(raw[index].comment_repliesCount) || 0
    }))

    return [comments, total]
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
