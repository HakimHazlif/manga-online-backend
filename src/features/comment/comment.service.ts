import { PaginationParams } from '../../common/pagination.params'
import AppError from '../../utils/error/AppError'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { CommentStatus } from './enums/CommentStatus'
import { IComment } from './comment.interface'
import { BaseService } from '../../core/services/base.service'
import { CommentableTypes } from './enums/CommentableTypes'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { Op } from '../../core/constants/Operators'
import { WhereCondition } from '../../core/ports/RepositoryOptions'
import { IManga } from '../manga/manga.interface'
import { IMangaReaction } from './manga/mangaReaction.interface'
import { IMangaCommentImage } from './manga/mangaCommentImage.interface'
import { IChapter } from '../chapter/chapter.interface'
import { IChapterReaction } from './chapter/chapterReaction.interface'
import { IChapterCommentImage } from './chapter/chapterCommentImage.interface'
import { IPost } from '../post/post.interface'
import { IPostCommentImage } from './post/postCommentImage.interface'
import { IPostReaction } from './post/postReaction.interface'

export type CommentModelName = 'mangaComment' | 'chapterComment' | 'postComment'

export type CommentConfig = {
  mangaComment: {
    entity: IManga
    reaction: IMangaReaction
    image: IMangaCommentImage
  }

  chapterComment: {
    entity: IChapter
    reaction: IChapterReaction
    image: IChapterCommentImage
  }

  postComment: {
    entity: IPost
    reaction: IPostReaction
    image: IPostCommentImage
  }
}

export type CommentModel<T extends CommentModelName> = IComment<
  CommentConfig[T]['entity'],
  CommentConfig[T]['reaction'],
  CommentConfig[T]['image']
>

export class CommentService<
  TModelName extends CommentModelName
> extends BaseService<CommentModel<TModelName>> {
  constructor(
    protected readonly commentRepository: IBaseRepository<
      CommentModel<TModelName>
    >,
    table: TModelName
  ) {
    super(commentRepository, table)
  }

  async findCommentById(
    commentId: string
  ): Promise<CommentModel<TModelName> | null> {
    return await this.repository.findOneBy({ id: commentId })
  }

  // Find manga, chapter, or post's comments using referenceId
  async findUserScopedComments({
    where: { referenceId, parentId = null, userId },
    pagination
  }: {
    where: {
      referenceId: string
      parentId: string | null
      userId: string | undefined
    }
    pagination: PaginationParams
  }): Promise<[CommentModel<TModelName>[], number]> {
    const queryBuilder = FindOptionsBuilder.create<
      CommentModel<TModelName>
    >().where({ referenceId, parentId })

    if (!userId) queryBuilder.andWhere({ status: 'active' })
    else
      queryBuilder.andWhere({
        OR: [
          {
            userId,
            status: Op.not('deleted')
          },
          {
            userId: Op.not(userId),
            status: 'active'
          }
        ]
      })

    return this.findComments(queryBuilder, { userId }, pagination)
  }

  // Find manga, chapter, or post's comments using referenceId
  async findAllComments({
    where: { referenceId },
    pagination
  }: {
    where: {
      referenceId: string
    }
    pagination: PaginationParams
  }): Promise<[CommentModel<TModelName>[], number]> {
    const queryBuilder = FindOptionsBuilder.create<
      CommentModel<TModelName>
    >().where({ referenceId })

    return this.findComments(queryBuilder, { userId: undefined }, pagination)
  }

  private async findComments(
    queryBuilder: FindOptionsBuilder<CommentModel<TModelName>>,
    { userId }: { userId: string | undefined },
    pagination: PaginationParams
  ): Promise<[CommentModel<TModelName>[], number]> {
    const [comments, total] = await this.repository.findAndCount(
      queryBuilder
        .relations({
          user: true,
          images: true,
          reactions: true
        })
        .select({
          user: {
            id: true,
            username: true,
            avatar: true,
            providerId: true
          }
        })
        .orderBy({ createdAt: 'DESC' })
        .skip(pagination.offset)
        .take(pagination.limit)
        .build()
    )

    if (!comments.length) return [[], total]

    let repliesCountMap = await this.getRepliesCountMap(
      {
        commentIds: comments.map((c) => c.id),
        userId
      },
      true
    )

    const enrichedComments = comments.map(
      (comment: CommentModel<TModelName>) => ({
        ...comment,
        repliesCount: repliesCountMap[comment.id] || 0
      })
    )

    return [enrichedComments, total]
  }

  // Task: remove this method after replaced it
  // async findCommentsByEntityId(
  //   id: string,
  //   currentUserId: string | undefined,
  //   commentableType: CommentableTypes,
  //   pagination: PaginationParams,
  //   isAllComment: boolean = false
  // ): Promise<[CommentModel<TModelName>[], number]> {
  //   const where: WhereCondition<CommentModel<TModelName>> = {}

  //   if (commentableType === CommentableTypes.replies) {
  //     where.parentId = id
  //   } else {
  //     where.referenceId = id
  //   }

  //   const queryBuilder = FindOptionsBuilder.create<
  //     CommentModel<TModelName>
  //   >()
  //     .where(where)
  //     .relations({
  //       user: true,
  //       images: true,
  //       reactions: true
  //     })
  //     .select({
  //       user: {
  //         id: true,
  //         username: true,
  //         avatar: true,
  //         providerId: true
  //       }
  //     })

  //   this.applyStatusFilter(
  //     queryBuilder,
  //     {
  //       commentableId: id,
  //       commentableType
  //     },
  //     currentUserId,
  //     isAllComment
  //   )

  //   queryBuilder
  //     .orderBy({ createdAt: 'DESC' })
  //     .skip(pagination.offset)
  //     .take(pagination.limit)

  //   const [comments, total] = await this.repository.findAndCount(
  //     queryBuilder.build()
  //   )

  //   if (!comments.length) return [[], total]

  //   let repliesCountMap = await this.getRepliesCountMap(
  //     comments.map((c: CommentModel<TModelName>) => c.id),
  //     currentUserId
  //   )

  //   const enrichedComments = comments.map(
  //     (comment: CommentModel<TModelName>) => ({
  //       ...comment,
  //       repliesCount: repliesCountMap[comment.id] || 0
  //     })
  //   )

  //   return [enrichedComments, total]
  // }

  private async getRepliesCountMap(
    {
      commentIds,
      userId
    }: {
      commentIds: string[]
      userId: string | undefined
    },
    all: boolean = false
  ): Promise<Record<string, number>> {
    const repliesCount = await this.repository.aggregate<{
      parentId: string
      count: number
    }>({
      groupBy: ['parentId'],
      where: this.buildRepliesCountWhere({ userId, commentIds }, all),
      count: { id: { AS: 'count' } }
    })

    return repliesCount.reduce<Record<string, number>>((map, row) => {
      map[row.parentId] = row.count
      return map
    }, {})
  }

  private buildRepliesCountWhere(
    {
      userId,
      commentIds
    }: { userId: string | undefined; commentIds: string[] },
    all: boolean = false
  ): WhereCondition<CommentModel<TModelName>> {
    const where: WhereCondition<CommentModel<TModelName>> = {
      parentId: Op.in(commentIds)
    }

    if (all) return where

    if (!userId) where.status = 'active'
    else {
      where['OR'] = [
        {
          userId,
          status: Op.not('deleted')
        },
        {
          userId: Op.not(userId),
          status: 'active'
        }
      ]
    }

    return where
  }

  // private async getRepliesCountMap(
  //   commentIds: string[],
  //   currentUserId: string | undefined
  // ): Promise<Record<string, number>> {
  //   let sqlString = `
  //       SELECT
  //         reply.commentable_id AS commentId,
  //         COUNT(reply.id) AS count
  //       FROM comment reply
  //       WHERE reply.commentable_type = ?
  //       AND reply.commentable_id IN (?)
  //     `

  //   const sqlParameters: (CommentableTypes | string | string[])[] = [
  //     CommentableTypes.replies,
  //     commentIds
  //   ]

  //   if (!currentUserId) {
  //     sqlString += ` AND reply.status = "active"`
  //   }
  //   // queryBuilder.andWhere({ status: 'active' })
  //   else {
  //     sqlString += ` AND (
  //         reply.user_id = ? AND reply.status != "deleted"
  //         OR reply.user_id != ? AND reply.status = "active"
  //       )
  //     `

  //     sqlParameters.push(currentUserId)
  //     sqlParameters.push(currentUserId)
  //   }

  //   sqlString += ` GROUP BY reply.commentable_id`

  //   const repliesCountRaw = await this.ormModule.sqlQuery(
  //     sqlString,
  //     sqlParameters
  //   )

  //   return repliesCountRaw.reduce(
  //     (
  //       map: Record<string, number>,
  //       row: { commentId: string; count: string }
  //     ) => {
  //       map[row.commentId] = parseInt(row.count, 10)
  //       return map
  //     },
  //     {} as Record<string, number>
  //   )
  // }

  // private applyStatusFilter(
  //   queryBuilder: FindOptionsBuilder<CommentModel<TModelName>>,
  //   commentRequirements: {
  //     commentableId: string
  //     commentableType: CommentableTypes
  //   },
  //   currentUserId: string | undefined,
  //   isAllComment: boolean
  // ): void {
  //   if (isAllComment) {
  //     queryBuilder.where(commentRequirements)
  //     return
  //   }

  //   if (!currentUserId)
  //     queryBuilder.andWhere({ ...commentRequirements, status: 'active' })
  //   else
  //     queryBuilder.andWhere({
  //       OR: [
  //         {
  //           ...commentRequirements,
  //           userId: currentUserId,
  //           status: Op.not('deleted')
  //         },
  //         {
  //           ...commentRequirements,
  //           userId: Op.not(currentUserId),
  //           status: 'active'
  //         }
  //       ]
  //     })
  // }

  async deleteCommentAndReplies(
    commentId: string,
    userId: string
  ): Promise<CommentModel<TModelName>> {
    const updatedComment = await this.repository.findOneAndUpdate({
      findOptions: { where: { id: commentId, userId } },
      data: { status: CommentStatus.deleted }
    })

    if (!updatedComment)
      throw new AppError('لم يتم العثور على التعليق المتوخى حذفه', 404)

    if (updatedComment.status !== CommentStatus.deleted)
      throw new AppError('حذف التعليق فشل', 404)

    // The one of the cons of decoupling the business logic from a specific ORM module is that you cannot use transations. Here, at least we gruarantee that if the main comment/reply is deleted, its replies may will be deleted as well. I said 'may' because there is possibility of failure, but from my perspective, that doesn't make a significant difference right now for the following reasons:
    // 1. The replies are nested across multiple levels (each reply can, in turn, has its own replies) and it would be costly to update the status of each one individually.
    // 2.  Adding an `if` statement to verify how many rows were affected is not appropriate to complete this logic, because there are cases where a comment/reply has zero replies.
    // 3. In the frontend UI, if a comment/reply is deleted, it won't be displayed, and consequently, its replies won't be displayed either, even if they are NOT deleted in database.
    // I realize that ignoring whether replies have been deleted or not is a bad practice. But that is the cost of trade-off. making the application adaptable prevents us from using transactions, at least for now.
    await this.repository.update({
      where: {
        commentableId: commentId,
        commentableType: CommentableTypes.replies
      },
      data: { status: CommentStatus.deleted }
    })

    const comment = await this.repository.findOneBy({ id: commentId })

    if (!comment) {
      throw new AppError('لم يتم العثور على التعليق المتوخى حذفه', 404)
    }

    return comment
  }

  async updateCommentStatusByAdmin(
    commentId: string,
    newStatus: CommentStatus
  ): Promise<CommentModel<TModelName>> {
    const comment = await this.repository.findOneAndUpdate({
      findOptions: FindOptionsBuilder.create<CommentModel<TModelName>>()
        .where({ id: commentId })
        .build(),
      data: { status: newStatus }
    })
    if (!comment) throw new AppError('حدث خطأ في تحويل حالة التعليق!', 404)

    if (comment && !this.isValidStatusTransition(comment.status))
      throw new AppError('حدث خطأ في تحويل حالة التعليق!', 404)

    return comment
  }

  private isValidStatusTransition(currentStatus: CommentStatus): boolean {
    if (currentStatus === CommentStatus.deleted) return false

    return true
  }
}
