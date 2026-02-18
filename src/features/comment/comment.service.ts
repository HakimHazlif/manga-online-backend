import { Comment } from '../../adapters/typeorm/entities/comment.entity'
import { PaginationParams } from '../../common/pagination.params'
import AppError from '../../utils/error/AppError'
// import ormModule from '../../config/ormModule'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { CommentStatus } from './enums/CommentStatus'
import { IComment } from './comment.interface'
import { QueryBuilder } from '../../core/ports/QueryBuilder'
import { BaseService } from '../../core/services/base.service'
import { CommentableTypes } from './enums/CommentableTypes'
import { OrmModuleFactory } from '../../core/factory/ormModuleFactory'
import { OrmModule } from '../../core/ports/OrmModule'

export class CommentService extends BaseService<IComment> {
  constructor(
    protected readonly commentRepository: IBaseRepository<IComment>,
    private readonly ormModule: OrmModule
  ) {
    super(commentRepository, 'comment')
  }

  async findCommentById(commentId: number): Promise<Comment | null> {
    return await this.repository.findOneBy({ id: commentId })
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
      .leftJoin('comment.reactions', 'reactions')
      .select([
        'comment',
        'user.id',
        'user.username',
        'user.avatar',
        'user.providerId',
        'images',
        'reactions'
      ])
      .where(where)

    this.applyStatusFilter(queryBuilder, 'comment', currentUserId, isAllComment)

    queryBuilder
      .orderBy('comment.createdAt', 'DESC')
      .skip(pagination.offset)
      .take(pagination.limit)

    const [comments, total] = await queryBuilder.getManyAndCount()

    if (!comments.length) return [[], total]

    let repliesCountMap = await this.getRepliesCountMap(
      comments.map((c: Comment) => c.id),
      currentUserId,
      isAllComment
    )

    const enrichedComments = comments.map((comment: Comment) => ({
      ...comment,
      repliesCount: repliesCountMap[comment.id] || 0
    }))

    return [enrichedComments, total]
  }

  private async getRepliesCountMap(
    commentIds: number[],
    currentUserId: number | undefined,
    isAllComment: boolean
  ): Promise<Record<number, number>> {
    const repliesBuilder = this.repository
      .createQueryBuilder('reply')
      .select('reply.commentableId', 'commentId')
      .addSelect('COUNT(reply.id)', 'count')
      .where('reply.commentableType = :commentableType', {
        commentableType: CommentableTypes.replies
      })
      .andWhere('reply.commentableId IN (:...commentIds)', {
        commentIds
      })
      .groupBy('reply.commentableId')

    this.applyStatusFilter(repliesBuilder, 'reply', currentUserId, isAllComment)

    const repliesCountRaw = await repliesBuilder.getRawMany()

    return repliesCountRaw.reduce(
      (
        map: Record<number, number>,
        row: { commentId: number; count: string }
      ) => {
        map[row.commentId] = parseInt(row.count, 10)
        return map
      },
      {} as Record<number, number>
    )
  }

  private applyStatusFilter(
    queryBuilder: QueryBuilder<Comment>,
    alias: string,
    currentUserId: number | undefined,
    isAllComment: boolean
  ) {
    if (isAllComment) return

    if (!currentUserId) queryBuilder.andWhere(`${alias}.status = "active"`)
    else
      queryBuilder.andWhere(
        `
          (
            (${alias}.userId = :userId AND ${alias}.status != "deleted")
            OR
            (${alias}.userId != :userId AND ${alias}.status = "active")
          )
        `,
        { userId: currentUserId }
      )
  }

  async deleteCommentAndReplies(
    commentId: number,
    userId: number
  ): Promise<Comment> {
    const txManager = this.ormModule.getTransactionManager?.()

    if (!txManager) {
      throw new AppError('Transaction manager not available', 500)
    }

    return txManager.runInTransaction(async (repos) => {
      // Update the main comment
      await repos.Comment.update(
        { id: commentId, userId },
        { status: CommentStatus.deleted }
      )

      // Update all replies of this comment
      await repos.Comment.update(
        { commentableId: commentId, commentableType: CommentableTypes.replies },
        { status: CommentStatus.deleted }
      )

      // Fetch the updated comment
      const comment = await repos.Comment.findOneBy({ id: commentId })

      if (!comment) {
        throw new AppError('لم يتم العثور على التعليق', 404)
      }

      return comment
    })
  }

  async updateCommentStatusByAdmin(
    commentId: number,
    newStatus: CommentStatus
  ): Promise<IComment> {
    const comment = await this.repository.findOneAndUpdate(
      { id: commentId },
      { status: newStatus }
    )
    if (!comment) throw new AppError('حدث خطأ في تحويل حالة التعليق!', 404)

    if (comment && !this.isValidStatusTransition(comment.status, newStatus))
      throw new AppError('حدث خطأ في تحويل حالة التعليق!', 404)

    return comment
  }

  private isValidStatusTransition(
    currentStatus: CommentStatus,
    newStatus: CommentStatus
  ): boolean {
    if (currentStatus === CommentStatus.deleted) return false

    return true
  }
}
