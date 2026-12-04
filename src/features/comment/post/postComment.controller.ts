import { CommentController } from '../comment.controller'
import { PostCommentService } from './postComment.service'
import { PostCommentImageService } from './postCommentImage.service'

export class PostCommentController extends CommentController<
  'postComment',
  PostCommentService
> {
  constructor(
    postCommentService: PostCommentService,
    postCommentImageService: PostCommentImageService
  ) {
    super(postCommentService, postCommentImageService)
  }
}
