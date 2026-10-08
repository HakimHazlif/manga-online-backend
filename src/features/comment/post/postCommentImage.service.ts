import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { IPost } from '../../post/post.interface'
import { CommentImageService } from '../commentImage.service'
import { IPostComment } from './postComment.inteface'
import { IPostCommentImage } from './postCommentImage.interface'

export class PostCommentImageService extends CommentImageService<'postCommentImage'> {
  constructor(
    protected readonly commentImageRepository: IBaseRepository<IPostCommentImage>
  ) {
    super(commentImageRepository, 'chapterCommentImage')
  }
}
