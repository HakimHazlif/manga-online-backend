import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../../middlewares/request.middleware'
import commentRouter from '../../features/comment/comment.route'
import bookmarkRouter from '../bookmark/bookmark.route'
import favoriteRouter from '../favorite/favorite.route'
import {
  setFilter,
  setPaginationSortation
} from '../../middlewares/query.middleware'
import { authController } from '../../config/instances'
import { CreateChapterDto } from '../../dtos/chapter/create-chapter.dto'
import { UpdateChapterDto } from '../../dtos/chapter/update-chapter.dto'
import { permissionController } from '../permission/permission.module'
import { bookmarkController } from '../bookmark/bookmark.module'
import { chapterController } from './chapter.module'
import { favoriteController } from '../favorite/favorite.module'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, chapterController.findAll)
  .post(
    authController.authProtect,
    validateBodyDto(CreateChapterDto),
    permissionController.restrictTo('add_chapter'),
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
  .get(
    validRequiredParams(),
    chapterController.includeRelations('pages'),
    chapterController.findOneById
  )
  .patch(
    authController.authProtect,
    permissionController.restrictTo('edit_chapter'),
    validRequiredParams(),
    validateBodyDto(UpdateChapterDto),
    chapterController.update
  )
  .delete(
    authController.authProtect,
    permissionController.restrictTo('delete_chapter'),
    validRequiredParams(),
    chapterController.delete
  )

router.use('/:id/comments', commentRouter)
router.use('/:id/bookmarks', bookmarkRouter)
router.use('/:id/favorites', favoriteRouter)

export default router
