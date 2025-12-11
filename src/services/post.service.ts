import { FindPostParams } from '../dtos/post/find-post.params'
import { Post } from '../entities/post.entity'
import { BaseService } from '../core/base.service'
import { EntityTarget, Repository } from 'typeorm'

export class PostService extends BaseService<Post, FindPostParams> {
  constructor(entity: EntityTarget<Post>) {
    super(entity, 'posts')
  }
}
