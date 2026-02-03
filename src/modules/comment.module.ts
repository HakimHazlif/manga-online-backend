import { ormConfiguration } from '../config/db'
import { CommentController } from '../controllers/comment.controller'
import { CommentService } from '../services/comment.service'
import { CommentImageService } from '../services/commentImage.service'

const commentImageService = ormConfiguration.createService(
  'CommentImage',
  CommentImageService
)

const { service: commentService, controller: commentController } =
  ormConfiguration.createModule('Comment', CommentService, CommentController, {
    injectIntoController: [commentImageService]
  })

export { commentService, commentController }
