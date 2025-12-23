import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import commentRouter from './comment.route'
import bookmarkRouter from './bookmark.route'
import favoriteRouter from './favorite.route'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import {
  authController,
  bookmarkController,
  chapterController,
  favoriteController,
  permissionsController
} from '../config/instances'
import { CreateChapterDto } from '../dtos/chapter/create-chapter.dto'
import { UpdateChapterDto } from '../dtos/chapter/update-chapter.dto'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, chapterController.findAll)
  .post(
    authController.authProtect,
    validateBodyDto(CreateChapterDto),
    permissionsController.restrictTo('add_chapter'),
    chapterController.creat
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
  '/mangaSlug/:mangaSlug',
  validRequiredParams([{ param: 'mangaSlug', isNumric: false }]),
  setFilter,
  setPaginationSortation,
  chapterController.getMangaByItsSlug,
  chapterController.getChaptersByMangaSlug
)
router.get(
  '/mangaSlug/:mangaSlug/all',
  validRequiredParams([{ param: 'mangaSlug', isNumric: false }]),
  chapterController.getMangaByItsSlug,
  chapterController.getAllChaptersOfManga
)
router.get(
  '/slug/:slug/:mangaSlug',
  validRequiredParams([
    { param: 'slug', isNumric: false },
    { param: 'mangaSlug', isNumric: false }
  ]),
  chapterController.getChapterBySlugAndMangaIdWithPages
)

router
  .route('/:id')
  .get(validRequiredParams(), chapterController.findOneById)
  .patch(
    authController.authProtect,
    permissionsController.restrictTo('edit_chapter'),
    validRequiredParams(),
    validateBodyDto(UpdateChapterDto),
    chapterController.update
  )
  .delete(
    authController.authProtect,
    permissionsController.restrictTo('delete_chapter'),
    validRequiredParams(),
    chapterController.delete
  )

router.use('/:id/comments', commentRouter)
router.use('/:id/bookmarks', bookmarkRouter)
router.use('/:id/favorites', favoriteRouter)

export default router
