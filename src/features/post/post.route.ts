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
import { postSortingParams } from './dto/sortPost.dto'

const router = express.Router()

router.get(
  '/',
  validateFilterDto(FindPostParams),
  applyPagination,
  applySortingParams(postSortingParams),
  postController.findAll
)
router.get(
  '/:id',
  validRequiredParams(),
  postController.includeRelations({ user: true }),
  postController.findOneById
)

router.use(authController.authProtect)

router.post(
  '/',
  permissionController.restrictTo('add_post'),
  validateBodyDto(CreatePostDto),
  postController.create
)

router.get(
  '/recent',
  permissionController.restrictTo('read_recent_posts'),
  postController.findRecent
)

// TODO: add comment here
// router.use('/:id/comments', createCommentRouter(postCommentController, postReactionController))

export default router
