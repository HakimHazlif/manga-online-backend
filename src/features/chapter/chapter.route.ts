import express from 'express'
import commentRouter from '../../features/comment/comment.route'
import bookmarkRouter from '../bookmark/bookmark.route'
import favoriteRouter from '../favorite/favorite.route'
import { CreateChapterDto } from './dto/create-chapter.dto'
import { UpdateChapterDto } from './dto/update-chapter.dto'
import { permissionController } from '../permission/permission.module'
import { bookmarkController } from '../bookmark/bookmark.module'
import { chapterController } from './chapter.module'
import { favoriteController } from '../favorite/favorite.module'
import { setPaginationAndSortation } from '../../middlewares/queries/setPaginationAndSortation.middleware'
import { setFilter } from '../../middlewares/queries/setFilter.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationAndSortation, chapterController.findAll)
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
  '/mangaSlug/:mangaSlug',
  validRequiredParams([{ param: 'mangaSlug', isNumric: false }]),
  setFilter,
  setPaginationAndSortation,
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
