import { FindPostParams } from './dto/find-post.params'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IPost } from './post.interface'
import { BaseService } from '../../core/services/base.service'

export class PostService extends BaseService<IPost, FindPostParams> {
  constructor(protected readonly postRepository: IBaseRepository<IPost>) {
    super(postRepository, 'posts')
  }
}
