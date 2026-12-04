import { FindPostParams } from './dto/find-post.params'
import { PostService } from './post.service'
import { IPost } from './post.interface'
import { BaseController } from '../../core/controllers/base.controller'
import catchAsync from '../../utils/catchAsync'
import { postSelector } from '../../adapters/prisma/selectors/post.selector'
import { OkResponse } from '../../utils/response/OkResponse'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'

export class PostController extends BaseController<IPost, PostService> {
  constructor(PostService: PostService) {
    super(PostService)
  }

  findRecent = catchAsync(async (req, res, next) => {
    const posts = await this.service.findManyBy({
      select: { ...postSelector, ...commonSelector },
      orderBy: { createdAt: 'DESC' },
      take: 5
    })

    new OkResponse(res, posts).send()
  })
}
