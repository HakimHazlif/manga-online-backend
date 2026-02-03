import { BaseController } from '../../core/base.controller'
import { FindPostParams } from '../../dtos/post/find-post.params'
import { PostService } from './post.service'
import { IPost } from './post.interface'

export class PostController extends BaseController<
  IPost,
  PostService,
  FindPostParams
> {
  constructor(PostService: PostService) {
    super(PostService)
  }
}
