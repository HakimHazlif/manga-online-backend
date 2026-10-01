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
import { applyPaginationAndSorting } from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { validateFilterDto } from '../../middlewares/queries/validateFilterDto.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'
import { FindChapterParams } from './dto/find-chapter.params'
import { FindBookmarkParams } from '../bookmark/dto/find-bookmark-params.dto'
import { FindFavoriteParams } from '../favorite/dto/find-favorite-params.dto'
import { chapterCommentController } from '../comment/chapter/chapterComment.module'
import { chapterReactionController } from '../comment/chapter/chapterReaction.module'

const router = express.Router()

router
  .route('/')
  .get(
    validateFilterDto(FindChapterParams),
    applyPaginationAndSorting,
    chapterController.findAll
  )
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_chapter'),
    validateBodyDto(CreateChapterDto),
    chapterController.create
  )

router.get(
  '/bookmarks',
  authController.authProtect,
  validateFilterDto(FindBookmarkParams),
  applyPaginationAndSorting,
  bookmarkController.findOwnBookmarks
)
router.get(
  '/favorites',
  authController.authProtect,
  validateFilterDto(FindFavoriteParams),
  applyPaginationAndSorting,
  favoriteController.findOwnFavorites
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

router.use(
  '/:id/comments',
  createCommentRouter(chapterCommentController, chapterReactionController)
)
router.use('/:id/bookmarks', bookmarkRouter)
router.use('/:id/favorites', favoriteRouter)

export default router
