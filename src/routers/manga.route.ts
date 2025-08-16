import express from 'express'
import {
  // getMangaBySlug,
  // getMangaById,
  // getMostViewedManga,
  // addManga,
  // deleteManga,
  // getMangaByCategory,
  // updateManga,
  // getSearchedManga,
  // getHotManga,
  MangaController
} from '../controllers/manga.controller'
// import { getChaptersOfManga } from '../controllers/chapter.controller'
import {
  extractQueryFilters,
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import { createReview } from '../controllers/reviews.controller'
import { UserContoller } from '../controllers/auth.controller'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import { ChapterController } from '../controllers/chapter.controller'

const userController = new UserContoller()
const mangaController = new MangaController()
const chapterController = new ChapterController()

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, mangaController.findAll)
  .post(
    userController.authProtect,
    restrictTo('add_manga'),
    sanitizeBodyFields('add'),
    mangaController.creatOne
  )

// router.get(
//   '/:id/chapters',
//   validRequiredParams(),
//   // extractQueryFilters('chapter', 'WHERE manga_id = ?', true),
//   setFilter,
//   setPaginationSortation,
//   chapterController.findManyByMangaId
// )
router.get('/id/:id', validRequiredParams(), mangaController.findOneById)
router.get(
  '/slug/:slug',
  validRequiredParams(['slug']),
  mangaController.getMangaBySlug
)
router.get(
  '/category/:categoryId',
  validRequiredParams(['categoryId']),
  setPaginationSortation,
  mangaController.getMangaByCategory
)
// router
//   .route('/:id')
//   .patch(
//     userController.authProtect,
//     restrictTo('edit_manga'),
//     validRequiredParams(),
//     sanitizeBodyFields('update', ['user_id']),
//     updateManga
//   )
//   .delete(
//     userController.authProtect,
//     restrictTo('delete_manga'),
//     validRequiredParams(),
//     deleteManga
//   )

router
  .route('/:id/reviews')
  .post(userController.authProtect, restrictTo('add_comment'), createReview)

export default router
