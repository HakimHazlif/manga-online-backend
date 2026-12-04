import { composer } from '../../../config/ormModule'
import { PostCommentController } from './postComment.controller'
import { PostCommentService } from './postComment.service'
import { PostCommentImageService } from './postCommentImage.service'

const postCommentImageService = composer.createService(
  'PostCommentImage',
  PostCommentImageService
)

const { service: postCommentService, controller: postCommentController } =
  composer.createModule(
    'PostComment',
    PostCommentService,
    PostCommentController,
    {
      injectIntoController: [postCommentImageService]
    }
  )

export { postCommentService, postCommentController }
