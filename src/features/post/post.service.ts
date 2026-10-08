import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IPost } from './post.interface'
import { BaseService } from '../../core/services/base.service'
import { postSelector } from '../../adapters/prisma/selectors/post.selector'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { joinedUserSelector } from '../../adapters/prisma/selectors/user.selector'
import { SelectConfig } from '../../core/ports/RepositoryOptions'

export class PostService extends BaseService<IPost> {
  constructor(protected readonly postRepository: IBaseRepository<IPost>) {
    const selectPost: SelectConfig<IPost> = {
      ...postSelector,
      ...commonSelector,
      user: joinedUserSelector
    }
    super(postRepository, selectPost, 'posts')
  }
}
