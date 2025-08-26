import express from 'express'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import { createReview } from '../controllers/reviews.controller'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import { authController, mangaController } from '../config/instances'
import commentRouter from './comment.route'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, mangaController.findAll)
  .post(
    authController.authProtect,
    restrictTo('add_manga'),
    sanitizeBodyFields(),
    mangaController.creat
  )

router.get('/id/:id', validRequiredParams(), mangaController.findOneById)
router.get(
  '/slug/:slug',
  validRequiredParams([{ param: 'slug', isNumric: false }]),
  mangaController.getMangaBySlug
)

router
  .route('/:id')
  .patch(
    authController.authProtect,
    restrictTo('edit_manga'),
    validRequiredParams(),
    sanitizeBodyFields(['userId']),
    mangaController.update
  )
  .delete(
    authController.authProtect,
    restrictTo('delete_manga'),
    validRequiredParams(),
    mangaController.delete
  )

router
  .route('/:id/reviews')
  .post(authController.authProtect, restrictTo('add_comment'), createReview)

router.use('/:id/comments', commentRouter)

export default router
