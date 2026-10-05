import express from 'express'
import { CreatePostDto } from './dto/create-post.dto'
import { permissionController } from '../permission/permission.module'
import { postController } from './post.module'
import { validateFilterDto } from '../../middlewares/queries/validateFilterDto.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'
import { FindPostParams } from './dto/find-post.params'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { SortPostParams } from './dto/sortPost.dto'

const router = express.Router()

router.get(
  '/',
  validateFilterDto(FindPostParams),
  applyPagination,
  applySortingParams(SortPostParams),
  postController.findAll
)
router.get(
  '/:id',
  validRequiredParams(),
  postController.includeRelations({ user: true }),
  postController.findOneById
)
router.post(
  '/',
  authController.authProtect,
  permissionController.restrictTo('manage_posts'),
  validateBodyDto(CreatePostDto),
  postController.create
)

// TODO: add comment here
// router.use('/:id/comments', createCommentRouter(postCommentController, postReactionController))

export default router
