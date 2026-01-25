import { FindPostParams } from '../dtos/post/find-post.params'
import { Post } from '../entities/post.entity'
import { BaseService } from '../core/base.service'
import { EntityTarget, Repository } from 'typeorm'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'

export class PostService extends BaseService<Post, FindPostParams> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(Post), 'posts')
  }
}
