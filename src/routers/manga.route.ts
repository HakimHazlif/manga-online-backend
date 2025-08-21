import express from 'express'
import { MangaController } from '../controllers/manga.controller'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import { createReview } from '../controllers/reviews.controller'
import { AuthController } from '../controllers/auth.controller'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import { ChapterController } from '../controllers/chapter.controller'

const authController = new AuthController()
const mangaController = new MangaController()
const chapterController = new ChapterController()

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, mangaController.findAll)
  .post(
    authController.authProtect,
    restrictTo('add_manga'),
    sanitizeBodyFields('add'),
    mangaController.creat
  )

router.get('/id/:id', validRequiredParams(), mangaController.findOneById)
router.get(
  '/slug/:slug',
  validRequiredParams(['slug']),
  mangaController.getMangaBySlug
)

router
  .route('/:id')
  .patch(
    authController.authProtect,
    restrictTo('edit_manga'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['userId']),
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

export default router
