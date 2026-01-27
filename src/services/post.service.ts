import { FindPostParams } from '../dtos/post/find-post.params'
import { Post } from '../entities/post.entity'
import { BaseService } from '../core/base.service'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'

export class PostService extends BaseService<Post, FindPostParams> {
  constructor(
    protected readonly postRepository: IBaseRepository<Post, RepositoryConfig>
  ) {
    super(postRepository, 'posts')
  }
}
