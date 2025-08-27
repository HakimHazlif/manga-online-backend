import { BaseController } from '../core/base.controller'
import { FindPostParams } from '../dtos/post/find-post.params'
import { Post } from '../entities/post.entity'
import { PostService } from '../services/post.service'

export class PostController extends BaseController<
  Post,
  PostService,
  FindPostParams
> {
  constructor(PostService: PostService) {
    super(PostService, 'user')
  }
}
