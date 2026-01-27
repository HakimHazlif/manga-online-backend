import { FindPostParams } from '../dtos/post/find-post.params'
import { BaseService } from '../core/base.service'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'
import { IPost } from '../types/entities/post.interface'

export class PostService extends BaseService<IPost, FindPostParams> {
  constructor(
    protected readonly postRepository: IBaseRepository<IPost, RepositoryConfig>
  ) {
    super(postRepository, 'posts')
  }
}
