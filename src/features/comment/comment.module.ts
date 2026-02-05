import ormModule from '../../config/ormModule'
import { CommentController } from './comment.controller'
import { CommentService } from './comment.service'
import { CommentImageService } from './commentImage.service'

const commentImageService = ormModule.createService(
  'CommentImage',
  CommentImageService
)

const { service: commentService, controller: commentController } =
  ormModule.createModule('Comment', CommentService, CommentController, {
    injectIntoController: [commentImageService]
  })

export { commentService, commentController }
