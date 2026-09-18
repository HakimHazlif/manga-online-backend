import { IPost } from '../../post/post.interface'
import { CommentImageService } from '../commentImage.service'
import { IPostComment } from './postComment.inteface'

export class PostCommentImageService extends CommentImageService<IPostComment> {}
