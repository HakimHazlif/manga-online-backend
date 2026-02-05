import { FindPostParams } from './dto/find-post.params'
import { PostService } from './post.service'
import { IPost } from './post.interface'
import { BaseController } from '../../core/controllers/base.controller'

export class PostController extends BaseController<
  IPost,
  PostService,
  FindPostParams
> {
  constructor(PostService: PostService) {
    super(PostService)
  }
}
