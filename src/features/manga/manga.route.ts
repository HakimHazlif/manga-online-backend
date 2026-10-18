import express from 'express'
import { createCommentRouter } from '../../features/comment/comment.route'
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

// TODO: for all query validation:
// - Add @Type(() => Number) for number type
// - Add @Type(() => Date) and @IsDate() for date type

const router = express.Router()

const requiredParams = [{ param: 'slug', isNumric: false }]

router
  .route('/')
  .get(
    // TODO: use the same pattern in validateFilterDto to all feature
    // add transform callback if it is necessary
    validateFilterDto(FindMangaParams, transformMangaFilter),
    applyPagination,
    applySortingParams(mangaSortingParams),
    applyCache,
    mangaController.findAll
  )
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_manga'),
    validateBodyDto(CreateMangaDto),
    mangaController.createAsOwner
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
  '/id/:id',
  validRequiredParams(),
  mangaController.includeRelations({ categories: true, status: true }),
  mangaController.findOneById
)
router.get(
  '/slug/:slug',
  validRequiredParams(requiredParams),
  mangaController.includeRelations({ categories: true, status: true }),
  mangaController.findOneBySlug
)

// TODO: This route is not needed if there is a route (.../chapters?mangaId=d5d...)
router.get(
  '/slug/:slug/chapters',
  validRequiredParams(requiredParams),
  validateFilterDto(FindChapterParams),
  applyPagination,
  applySortingParams(mangaSortingParams),
  mangaController.getMangaByItsSlug,
  chapterController.getMangaChapters
)

router.get(
  '/slug/:slug/chapters/:chapterSlug',
  validRequiredParams(requiredParams),
  mangaController.getMangaByItsSlug,
  chapterController.getBySlug
)

router.get(
  '/slug/:slug/all-chapters',
  validRequiredParams(requiredParams),
  mangaController.getMangaByItsSlug,
  chapterController.getAllMangaChapters
)

router
  .route('/:id')
  .patch(
    authController.authProtect,
    permissionController.restrictTo('edit_manga'),
    validRequiredParams(),
    mangaController.strictToOwner,
    validateBodyDto(UpdateMangaDto),
    mangaController.update
  )
  .delete(
    authController.authProtect,
    permissionController.restrictTo('delete_manga'),
    validRequiredParams(),
    mangaController.strictToOwner,
    mangaController.delete
  )

router.get(
  '/slug/:slug/similar',
  validRequiredParams(requiredParams),
  mangaController.getSimilarManga
)

router.use(
  '/:id/comments',
  createCommentRouter(mangaCommentController, mangaReactionController)
)
router.use('/:id/bookmarks', bookmarkRouter)
router.use('/:id/favorites', favoriteRouter)
router.use('/:id/ratings', ratingRouter)

export default router
