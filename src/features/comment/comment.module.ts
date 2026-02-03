import { ormConfiguration } from '../../config/db'
import { CommentController } from './comment.controller'
import { CommentService } from './comment.service'
import { CommentImageService } from './commentImage.service'

const commentImageService = ormConfiguration.createService(
  'CommentImage',
  CommentImageService
)

const { service: commentService, controller: commentController } =
  ormConfiguration.createModule('Comment', CommentService, CommentController, {
    injectIntoController: [commentImageService]
  })

export { commentService, commentController }
