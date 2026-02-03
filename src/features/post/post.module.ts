import { ormConfiguration } from '../../config/db'
import { PostController } from './post.controller'
import { PostService } from './post.service'

const { service: postService, controller: postController } =
  ormConfiguration.createModule('Post', PostService, PostController)

export { postService, postController }
