import express from 'express'
import { createCommentRouter } from '../../features/comment/comment.route'
import bookmarkRouter from '../../features/bookmark/bookmark.route'
import favoriteRouter from '../favorite/favorite.route'
import statusRouter from '../status/status.route'
import ratingRouter from '../rating/rating.route'
import { CreateMangaDto } from './dto/create-manga.dto'
import { UpdateMangaDto } from './dto/update-manga.dto'
import { mangaController } from './manga.module'
import { permissionController } from '../permission/permission.module'
import { bookmarkController } from '../bookmark/bookmark.module'
import { favoriteController } from '../favorite/favorite.module'
import { ratingController } from '../rating/rating.module'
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
import { mangaCommentController } from '../comment/manga/mangaComment.module'
import { mangaReactionController } from '../comment/manga/mangaReaction.module'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { mangaSortingParams } from './dto/sortMangaParams.dto'
import { transformMangaFilter } from './util/transformMangaFilter'
import { applyCache } from '../../middlewares/applyCache'
import { searchRateLimit } from '../../middlewares/rateLimits/searchRateLimit'
import { validateSearchQuery } from '../../middlewares/queries/validateSearchQuery'
import { MangaSlugParam } from './dto/mangaSlug'
import { coverImageUploader } from '../../config/instances'

// TODO: for all query validation:
// - Add @Type(() => Number) for number type
// - Add @Type(() => Date) and @IsDate() for date type

const router = express.Router()

router
  .route('/')
  .get(
    validateFilterDto(FindMangaParams, transformMangaFilter),
    applyPagination,
    applySortingParams(mangaSortingParams),
    applyCache,
    mangaController.findAll
  )
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_manga', 'manage_hot_manga'),
    coverImageUploader.uploadCover, // multipart only; JSON passes through
    validateBodyDto(CreateMangaDto),
    mangaController.authorizeCreate,
    mangaController.createManga
  )

router.get(
  '/bookmarks',
  authController.authProtect,
  validateFilterDto(FindBookmarkParams),
  applyPagination,
  applySortingParams(mangaSortingParams),
  bookmarkController.getAllOwn
)
router.get(
  '/favorites',
  authController.authProtect,
  validateFilterDto(FindFavoriteParams),
  applyPagination,
  applySortingParams(mangaSortingParams),
  favoriteController.getAllOwn
)
router.get(
  '/ratings',
  authController.authProtect,
  validateFilterDto(FindRatingParams),
  applyPagination,
  applySortingParams(mangaSortingParams),
  ratingController.findAllOwn
)

router.get(
  '/mine',
  authController.authProtect,
  permissionController.restrictTo('manage_manga'),
  validateFilterDto(FindMangaParams, transformMangaFilter),
  applyPagination,
  applySortingParams(mangaSortingParams),
  mangaController.scopeToManageable,
  mangaController.findAll
)

router.get(
  '/search',
  searchRateLimit,
  validateSearchQuery,
  applyPagination,
  applySortingParams(mangaSortingParams),
  mangaController.findBySearch
)

router.get(
  '/id/:id',
  validRequiredParams(),
  mangaController.includeRelations({ categories: true, status: true }),
  applyCache,
  mangaController.findOneById
)
router.get('/id/:id/stats', validRequiredParams(), mangaController.getStats)
router.get(
  '/slug/:slug',
  validRequiredParams(MangaSlugParam),
  mangaController.includeRelations({ categories: true, status: true }),
  applyCache,
  mangaController.findOneBySlug
)

router.get(
  '/slug/:slug/chapters',
  validRequiredParams(MangaSlugParam),
  validateFilterDto(FindChapterParams),
  applyPagination,
  applySortingParams(mangaSortingParams),
  mangaController.getMangaByItsSlug,
  chapterController.getChaptersByMangaId
)

router.get(
  '/slug/:slug/chapters/:chapterSlug',
  validRequiredParams(MangaSlugParam),
  mangaController.getMangaByItsSlug,
  chapterController.getBySlug
)

router.get(
  '/slug/:slug/all-chapters',
  validRequiredParams(MangaSlugParam),
  mangaController.getMangaByItsSlug,
  chapterController.getAllMangaChapters
)

router
  .route('/:id')
  .patch(
    authController.authProtect,
    permissionController.restrictTo(
      'edit_manga',
      'edit_any_manga',
      'manage_hot_manga'
    ),
    validRequiredParams(),
    coverImageUploader.uploadCover, // multipart only; JSON passes through
    // A cover alone is a valid update; authorizeUpdate rejects empty ones.
    validateBodyDto(UpdateMangaDto, { allowEmptyObject: true }),
    mangaController.authorizeUpdate,
    mangaController.updateManga
  )
  .delete(
    authController.authProtect,
    permissionController.restrictTo('delete_manga', 'delete_any_manga'),
    validRequiredParams(),
    mangaController.strictToOwner,
    mangaController.delete
  )

router.get(
  '/slug/:slug/similar',
  validRequiredParams(MangaSlugParam),
  mangaController.getSimilarManga
)

router.use(
  '/:id/comments',
  createCommentRouter(mangaCommentController, mangaReactionController)
)
router.use('/:id/bookmarks', bookmarkRouter)
router.use('/:id/favorites', favoriteRouter)
router.use('/:id/ratings', ratingRouter)
router.use('/statuses', statusRouter)

export default router
