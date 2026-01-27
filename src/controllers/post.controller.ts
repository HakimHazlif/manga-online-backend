import { BaseController } from '../core/base.controller'
import { FindPostParams } from '../dtos/post/find-post.params'
import { PostService } from '../services/post.service'
import { IPost } from '../types/entities/post.interface'

export class PostController extends BaseController<
  IPost,
  PostService,
  FindPostParams
> {
  constructor(PostService: PostService) {
    super(PostService, 'user')
  }
}
