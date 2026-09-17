import { IPost } from '../../post/post.interface'
import { IPostCommentImage } from './postCommentImage.interface'
import { IPostReaction } from './postReaction.interface'

export interface IPostComment
  extends IComment<IPost, IPostReaction, IPostCommentImage> {}
