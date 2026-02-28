import express from 'express'
import commentRouter from '../../features/comment/comment.route'
import bookmarkRouter from '../../features/bookmark/bookmark.route'
import favoriteRouter from '../favorite/favorite.route'
import ratingRouter from '../rating/rating.route'
import { CreateMangaDto } from './dto/create-manga.dto'
import { UpdateMangaDto } from './dto/update-manga.dto'
import { mangaController } from './manga.module'
import { permissionController } from '../permission/permission.module'
import { bookmarkController } from '../bookmark/bookmark.module'
import { favoriteController } from '../favorite/favorite.module'
import { ratingController } from '../rating/rating.module'
import { setPaginationAndSortation } from '../../middlewares/queries/setPaginationAndSortation.middleware'
import { validateFilterDto } from '../../middlewares/queries/validateFilterDto.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'
import { chapterController } from '../chapter/chapter.module'
import { FindMangaParams } from './dto/find-manga.params'
import { FindBookmarkParams } from '../bookmark/dto/find-bookmark-params.dto'
import { FindFavoriteParams } from '../favorite/dto/find-favorite-params.dto'
import { FindRatingParams } from '../rating/dto/find-rating-params.dto'
import { FindChapterParams } from '../chapter/dto/find-chapter.params'

const router = express.Router()

router
  .route('/')
  .get(
    validateFilterDto(FindMangaParams),
    setPaginationAndSortation,
    mangaController.findAll
  )
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_manga'),
    validateBodyDto(CreateMangaDto),
    mangaController.create
  )

router.get(
  '/bookmarks',
  authController.authProtect,
  validateFilterDto(FindBookmarkParams),
  setPaginationAndSortation,
  bookmarkController.findOwnBookmarks
)
router.get(
  '/favorites',
  authController.authProtect,
  validateFilterDto(FindFavoriteParams),
  setPaginationAndSortation,
  favoriteController.findOwnFavorites
)
router.get(
  '/ratings',
  authController.authProtect,
  validateFilterDto(FindRatingParams),
  setPaginationAndSortation,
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
router.get(
  '/slug/:slug/chapters',
  validRequiredParams([{ param: 'slug', isNumric: false }]),
  validateFilterDto(FindChapterParams),
  setPaginationAndSortation,
  mangaController.getMangaByItsSlug,
  chapterController.getMangaChapters
)

router.get(
  '/slug/:slug/chapters/:chapterSlug',
  validRequiredParams([{ param: 'slug', isNumric: false }]),
  mangaController.getMangaByItsSlug,
  chapterController.getChapterBySlug
)

router.get(
  '/slug/:slug/all-chapters',
  validRequiredParams([{ param: 'slug', isNumric: false }]),
  mangaController.getMangaByItsSlug,
  chapterController.getAllMangaChapters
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
