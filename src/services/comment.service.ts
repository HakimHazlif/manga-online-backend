import { BaseService } from '../core/base.service'
import { DeepPartial, Not, Repository } from 'typeorm'
import { Comment } from '../entities/comment.entity'
import { CommentableTypes, CommentStatus } from '../types/review-comment.type'
import { PaginationParams } from '../common/pagination.params'
import AppError from '../utils/appError.class'

export class CommentService extends BaseService<Comment> {
  constructor(commentRepository: Repository<Comment>) {
    super(commentRepository, 'comment')
  }

  async getCommentsByMergedId(
    id: number,
    commentableType: CommentableTypes,
    pagination: PaginationParams
  ): Promise<[Comment[], number]> {
    let [comments, total] = await this.repository.findAndCount({
      where: {
        commentableId: id,
        commentableType,
        status: CommentStatus.active
      },
      relations: ['user', 'replies'],
      select: {
        user: {
          id: true,
          username: true,
          avatar: true
        }
      },
      order: { createdAt: 'DESC' },
      skip: pagination.offset,
      take: 10
    })

    if (!comments) throw new AppError('No comments found', 404)

    return [comments, total]
  }

  async updateOwnComment(
    userId: number,
    commentId: number,
    commentableId: number,
    commentableType: CommentableTypes,
    commentData: DeepPartial<Comment>,
    isDelete: boolean = false
  ) {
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
        404
      )

    const updatedComment = Object.assign(comment, commentData)
    return await this.repository.save(updatedComment)
  }
}
