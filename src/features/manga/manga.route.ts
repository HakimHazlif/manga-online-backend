import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../../middlewares/request.middleware'
import {
  setFilter,
  setPaginationSortation
} from '../../middlewares/query.middleware'
import { authController } from '../../config/instances'
import commentRouter from '../../features/comment/comment.route'
import bookmarkRouter from '../../features/bookmark/bookmark.route'
import favoriteRouter from '../favorite/favorite.route'
import ratingRouter from '../rating/rating.route'
import { CreateMangaDto } from '../../dtos/manga/create-manga.dto'
import { UpdateMangaDto } from '../../dtos/manga/update-manga.dto'
import { mangaController } from './manga.module'
import { permissionController } from '../permission/permission.module'
import { bookmarkController } from '../bookmark/bookmark.module'
import { favoriteController } from '../favorite/favorite.module'
import { ratingController } from '../rating/rating.module'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, mangaController.findAll)
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_manga'),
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

router.get(
  '/id/:id',
  validRequiredParams(),
  mangaController.includeRelations('categories', 'status'),
  mangaController.findOneById
)
router.get(
  '/slug/:slug',
  validRequiredParams([{ param: 'slug', isNumric: false }]),
  mangaController.includeRelations('categories', 'status'),
  mangaController.findOneBySlug
)

router
  .route('/:id')
  .patch(
    authController.authProtect,
    permissionController.restrictTo('edit_manga'),
    validRequiredParams(),
    validateBodyDto(UpdateMangaDto),
    mangaController.update
  )
  .delete(
    authController.authProtect,
    permissionController.restrictTo('delete_manga'),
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
