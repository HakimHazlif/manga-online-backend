import { Comment } from '../../adapters/typeorm/entities/comment.entity'
import { PaginationParams } from '../../common/pagination.params'
import AppError from '../../utils/error/AppError'
import { AppDataSource } from '../../config/ormModule'
import {
  IBaseRepository,
  RepositoryConfig
} from '../../core/ports/BaseRepository'
import { CommentStatus } from './enums/CommentStatus'
import { IComment } from './comment.interface'
import { QueryBuilder } from '../../core/ports/QueryBuilder'
import { BaseService } from '../../core/services/base.service'
import { CommentableTypes } from './enums/CommentableTypes'

export class CommentService extends BaseService<IComment> {
  constructor(
    protected readonly commentRepository: IBaseRepository<
      IComment,
      RepositoryConfig
    >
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
    const queryRunner = AppDataSource.createQueryRunner()

    // 2️⃣ Connect and start transaction
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      // 3️⃣ Update the main comment
      await queryRunner.manager.update(
        Comment,
        { id: commentId, userId },
        { status: CommentStatus.deleted }
      )

      // 4️⃣ Update all replies of this comment
      await queryRunner.manager.update(
        Comment,
        { commentableId: commentId, commentableType: CommentableTypes.replies },
        { status: CommentStatus.deleted }
      )

      // 5️⃣ Manually commit
      await queryRunner.commitTransaction()

      const comment = await queryRunner.manager.findOneBy(Comment, {
        id: commentId
      })
      if (!comment) throw new AppError('لم يتم العثور على التعليق', 404)

      return comment
    } catch (error) {
      // 6️⃣ Rollback if any error occurs
      await queryRunner.rollbackTransaction()
      throw new AppError(
        typeof error === 'string' ? error : 'فشل حذف التعليق',
        400
      )
    } finally {
      await queryRunner.release()
    }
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
