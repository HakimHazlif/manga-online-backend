import express from 'express'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import { authController, postController } from '../config/instances'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import { CreatePostDto } from '../dtos/post/create-post.dto'

const router = express.Router()

router.get('/', setFilter, setPaginationSortation, postController.findAll)
router.get('/:id', validRequiredParams(), postController.findOneById)
router.post(
  '/',
  authController.authProtect,
  validateBodyDto(CreatePostDto),
  restrictTo('manage_posts'),
  postController.creat
)

export default router
