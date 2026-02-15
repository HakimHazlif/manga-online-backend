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
import { setFilter } from '../../middlewares/queries/setFilter.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'
import { chapterController } from '../chapter/chapter.module'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationAndSortation, mangaController.findAll)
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
  setPaginationAndSortation,
  bookmarkController.findOwnBookmarks
)
router.get(
  '/favorites',
  authController.authProtect,
  setFilter,
  setPaginationAndSortation,
  favoriteController.findOwnFavorites
)
router.get(
  '/ratings',
  authController.authProtect,
  setFilter,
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
  setFilter,
  setPaginationAndSortation,
  mangaController.getMangaByItsSlug,
  chapterController.getMangaChapters
)

router.get(
  '/slug/:slug/chapters/:chapterSlug',
  validRequiredParams([{ param: 'slug', isNumric: false }]),
  setFilter,
  setPaginationAndSortation,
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
