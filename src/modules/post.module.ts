import { ormConfiguration } from '../config/db'
import { PostController } from '../controllers/post.controller'
import { PostService } from '../services/post.service'

const { service: postService, controller: postController } =
  ormConfiguration.createModule('Author', PostService, PostController)

export { postService, postController }
