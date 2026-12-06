import express from 'express'
import { createCommentRouter } from '../../features/comment/comment.route'
import bookmarkRouter from '../bookmark/bookmark.route'
import favoriteRouter from '../favorite/favorite.route'
import { CreateChapterDto } from './dto/create-chapter.dto'
import { UpdateChapterDto } from './dto/update-chapter.dto'
import { permissionController } from '../permission/permission.module'
import { bookmarkController } from '../bookmark/bookmark.module'
import { chapterController } from './chapter.module'
import { favoriteController } from '../favorite/favorite.module'
import { validateFilterDto } from '../../middlewares/queries/validateFilterDto.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'
import { FindChapterParams } from './dto/find-chapter.params'
import { FindBookmarkParams } from '../bookmark/dto/find-bookmark-params.dto'
import { FindFavoriteParams } from '../favorite/dto/find-favorite-params.dto'
import { chapterCommentController } from '../comment/chapter/chapterComment.module'
import { chapterReactionController } from '../comment/chapter/chapterReaction.module'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import {
  chapterSortingParams,
  SortChapterParams
} from './dto/sortChapterParams.dto'
import { applyCache } from '../../middlewares/applyCache'
import { transformChapterFilter } from './utils/transformChapterFilter'
import { mangaController } from '../manga/manga.module'
import { validateSearchQuery } from '../../middlewares/queries/validateSearchQuery'
import { searchRateLimit } from '../../middlewares/rateLimits/searchRateLimit'
import { pageImageUploader } from '../../config/instances'
import { SyncPagesDto } from './page/dto/sync-pages.dto'
import { downloadRateLimit } from '../../middlewares/rateLimits/downloadRateLimit'

const router = express.Router()

router
  .route('/')
  .get(
    validateFilterDto(FindChapterParams, transformChapterFilter),
    applyPagination,
    applySortingParams(chapterSortingParams),
    applyCache,
    chapterController.findAll
  )
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_chapter', 'add_chapter_to_any_manga'),
    pageImageUploader.uploadPageImages, // multipart only; JSON passes through
    validateBodyDto(CreateChapterDto),
    mangaController.strictToMangaOwner,
    chapterController.createChapter
  )

router.get(
  '/recent',
  authController.authProtect,
  permissionController.restrictTo('read_recent_chapters'),
  chapterController.findRecent
)

router.get(
  '/mine',
  authController.authProtect,
  permissionController.restrictTo('manage_chapters'),
  validateFilterDto(FindChapterParams, transformChapterFilter),
  applyPagination,
  applySortingParams(chapterSortingParams),
  chapterController.scopeToManageable,
  chapterController.findManageable
)

router.get(
  '/bookmarks',
  authController.authProtect,
  validateFilterDto(FindBookmarkParams),
  applyPagination,
  applySortingParams(chapterSortingParams),
  bookmarkController.getAllOwn
)
router.get(
  '/favorites',
  authController.authProtect,
  validateFilterDto(FindFavoriteParams),
  applyPagination,
  applySortingParams(chapterSortingParams),
  favoriteController.getAllOwn
)

router.get(
  '/search',
  searchRateLimit,
  validateSearchQuery,
  applyPagination,
  applySortingParams(chapterSortingParams),
  chapterController.findBySearch
)

router
  .route('/:id')
  .get(validRequiredParams(), chapterController.findOneById)
  .patch(
    authController.authProtect,
    permissionController.restrictTo('edit_chapter', 'edit_any_chapter'),
    validRequiredParams(),
    chapterController.strictToOwner,
    validateBodyDto(UpdateChapterDto, { allowEmptyObject: true }),
    chapterController.updateChapter
  )
  .delete(
    authController.authProtect,
    permissionController.restrictTo('delete_chapter', 'delete_any_chapter'),
    validRequiredParams(),
    chapterController.strictToOwner,
    chapterController.deleteChapter
  )

router
  .route('/:id/pages')
  .get(
    authController.authProtect,
    permissionController.restrictTo('edit_chapter', 'edit_any_chapter'),
    validRequiredParams(),
    chapterController.strictToOwner,
    chapterController.findPages
  )
  .put(
    authController.authProtect,
    permissionController.restrictTo('edit_chapter', 'edit_any_chapter'),
    validRequiredParams(),
    chapterController.strictToOwner,
    pageImageUploader.uploadPageImages,
    validateBodyDto(SyncPagesDto),
    chapterController.syncPages
  )

router.get(
  '/:id/download',
  downloadRateLimit,
  validRequiredParams(),
  chapterController.downloadPages
)

router.use(
  '/:id/comments',
  createCommentRouter(chapterCommentController, chapterReactionController)
)
router.use('/:id/bookmarks', bookmarkRouter)
router.use('/:id/favorites', favoriteRouter)

export default router
