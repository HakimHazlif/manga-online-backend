import express from 'express'
import {
  setFilter,
  setPaginationSortation
} from '../../middlewares/query.middleware'
import { authController } from '../../config/instances'
import {
  validateBodyDto,
  validRequiredParams
} from '../../middlewares/request.middleware'
import { CreatePostDto } from '../../dtos/post/create-post.dto'
import { permissionController } from '../permission/permission.module'
import { postController } from './post.module'

const router = express.Router()

router.get('/', setFilter, setPaginationSortation, postController.findAll)
router.get(
  '/:id',
  validRequiredParams(),
  postController.includeRelations('user'),
  postController.findOneById
)
router.post(
  '/',
  authController.authProtect,
  validateBodyDto(CreatePostDto),
  permissionController.restrictTo('manage_posts'),
  postController.creat
)

export default router
