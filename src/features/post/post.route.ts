import express from 'express'
import { CreatePostDto } from './dto/create-post.dto'
import { permissionController } from '../permission/permission.module'
import { postController } from './post.module'
import { setPaginationAndSortation } from '../../middlewares/queries/setPaginationAndSortation.middleware'
import { setFilter } from '../../middlewares/queries/setFilter.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'

const router = express.Router()

router.get('/', setFilter, setPaginationAndSortation, postController.findAll)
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
