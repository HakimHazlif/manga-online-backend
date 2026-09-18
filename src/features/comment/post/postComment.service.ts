import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { CommentService } from '../comment.service'
import { IPostComment } from './postComment.inteface'

export class PostCommentService extends CommentService<'postComment'> {
  constructor(
    protected readonly postCommentRepository: IBaseRepository<IPostComment>
  ) {
    super(postCommentRepository, 'postComment')
  }
}
