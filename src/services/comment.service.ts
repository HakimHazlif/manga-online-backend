import { BaseService } from '../core/base.service'
import { DeepPartial, Repository } from 'typeorm'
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
}
