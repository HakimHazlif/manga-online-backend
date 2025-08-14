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
import { getChaptersOfManga } from '../controllers/chapter.controller'
import {
  extractQueryFilters,
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import { createReview } from '../controllers/reviews.controller'
import { UserContoller } from '../controllers/auth.controller'

const userController = new UserContoller()
const mangaController = new MangaController()

const router = express.Router()

router.route('/').get(extractQueryFilters('manga'), mangaController.getAll)
// .post(
//   userController.authProtect,
//   restrictTo('add_manga'),
//   sanitizeBodyFields('add'),
//   addManga
// )
// router.get('/most-viewed', getMostViewedManga)
// router.get('/hot', getHotManga)
// router.post('/search', getSearchedManga)

router.get(
  '/:id/chapters',
  validRequiredParams(),
  extractQueryFilters('chapter', 'WHERE manga_id = ?', true),
  getChaptersOfManga
)
router.get('/id/:id', validRequiredParams(), mangaController.findOneById)
router.get(
  '/slug/:slug',
  validRequiredParams(['slug']),
  mangaController.getOneBySlug
)
// router.get(
//   '/category/:category_id',
//   validRequiredParams(['category_id']),
//   getMangaByCategory
// )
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
