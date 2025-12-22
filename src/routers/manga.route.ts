import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import {
  authController,
  bookmarkController,
  favoriteController,
  mangaController,
  permissionsController,
  ratingController
} from '../config/instances'
import commentRouter from './comment.route'
import bookmarkRouter from './bookmark.route'
import favoriteRouter from './favorite.route'
import ratingRouter from './rating.route'
import { CreateMangaDto } from '../dtos/manga/create-manga.dto'
import { UpdateMangaDto } from '../dtos/manga/update-manga.dto'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, mangaController.findAll)
  .post(
    authController.authProtect,
    permissionsController.restrictTo('add_manga'),
    validateBodyDto(CreateMangaDto),
    mangaController.creat
  )

router.get(
  '/bookmarks',
  authController.authProtect,
  setFilter,
  setPaginationSortation,
  bookmarkController.findOwnBookmarks
)
router.get(
  '/favorites',
  authController.authProtect,
  setFilter,
  setPaginationSortation,
  favoriteController.findOwnFavorites
)
router.get(
  '/ratings',
  authController.authProtect,
  setFilter,
  setPaginationSortation,
  ratingController.findOwnRatings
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
    permissionsController.restrictTo('edit_manga'),
    validRequiredParams(),
    validateBodyDto(UpdateMangaDto),
    mangaController.update
  )
  .delete(
    authController.authProtect,
    permissionsController.restrictTo('delete_manga'),
    validRequiredParams(),
    mangaController.delete
  )

router.get(
  '/slug/:slug/similar',
  validRequiredParams([{ param: 'slug', isNumric: false }]),
  mangaController.getSimilarManga
)

router.use('/:id/comments', commentRouter)
router.use('/:id/bookmarks', bookmarkRouter)
router.use('/:id/favorites', favoriteRouter)
router.use('/:id/ratings', ratingRouter)

export default router
