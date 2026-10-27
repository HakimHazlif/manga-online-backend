import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { CommentImageService } from '../commentImage.service'
import { IPostCommentImage } from './postCommentImage.interface'

export class PostCommentImageService extends CommentImageService<'postComment'> {
  constructor(
    protected readonly commentImageRepository: IBaseRepository<IPostCommentImage>
  ) {
    super(commentImageRepository, 'postCommentImage')
  }
}
