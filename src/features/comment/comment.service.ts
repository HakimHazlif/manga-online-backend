import { PaginationParams } from '../../common/pagination.params'
import AppError from '../../utils/error/AppError'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { CommentStatus } from './enums/CommentStatus'
import { IComment } from './comment.interface'
import { BaseService } from '../../core/services/base.service'
import { CommentableTypes } from './enums/CommentableTypes'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { Op } from '../../core/constants/Operators'
import {
  SelectConfig,
  WhereCondition
} from '../../core/ports/RepositoryOptions'
import { IManga } from '../manga/manga.interface'
import { IMangaReaction } from './manga/mangaReaction.interface'
import { IMangaCommentImage } from './manga/mangaCommentImage.interface'
import { IChapter } from '../chapter/chapter.interface'
import { IChapterReaction } from './chapter/chapterReaction.interface'
import { IChapterCommentImage } from './chapter/chapterCommentImage.interface'
import { IPost } from '../post/post.interface'
import { IPostCommentImage } from './post/postCommentImage.interface'
import { IPostReaction } from './post/postReaction.interface'
import {
  commentImageSelector,
  commentSelector
} from '../../adapters/prisma/selectors/comment.selector'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import {
  joinedUserSelector,
  userSelector
} from '../../adapters/prisma/selectors/user.selector'
import { reactionSelector } from '../../adapters/prisma/selectors/reaction.selector'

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
  selectComment: SelectConfig<CommentModel<TModelName>>
  constructor(
    protected readonly commentRepository: IBaseRepository<
      CommentModel<TModelName>
    >,
    table: TModelName
  ) {
    const selectComment: SelectConfig<CommentModel<TModelName>> = {
      content: true,
      parentId: true,
      referenceId: true,
      status: true,
      userId: true,
      ...commonSelector,
      images: commentImageSelector,
      user: joinedUserSelector,
      reactions: {
        ...reactionSelector,
        ...commonSelector,
        user: joinedUserSelector
      }
    } as unknown as SelectConfig<CommentModel<TModelName>>

    super(commentRepository, selectComment, table)
    this.selectComment = selectComment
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
        .select(this.selectComment)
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

  // TODO: remove this method after replaced it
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
  //     .include({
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
    const comment = await this.repository.findOneBy({ id: commentId })

    if (!comment) {
      throw new AppError('لم يتم العثور على التعليق المتوخى حذفه', 404)
    }

    // The database trigger takes the responsibility to cascaded update for parentage status
    const updatedComment = await this.repository.findOneAndUpdate({
      find: { where: { id: commentId, userId } },
      update: { status: CommentStatus.deleted }
    })

    if (!updatedComment || updatedComment.status !== CommentStatus.deleted)
      throw new AppError('حذف التعليق فشل', 404)

    return { ...comment, status: CommentStatus.deleted }
  }

  async updateCommentStatusByAdmin(
    commentId: string,
    newStatus: CommentStatus
  ): Promise<CommentModel<TModelName>> {
    const comment = await this.repository.findOneAndUpdate({
      find: { where: { id: commentId } },
      update: { status: newStatus }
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
