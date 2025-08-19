import express from 'express'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'

import { restrictTo } from '../middlewares/protect.middleware'
import { UserContoller } from '../controllers/auth.controller'
import { CategoryController } from '../controllers/category.controller'
import { MangaController } from '../controllers/manga.controller'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'

const userController = new UserContoller()
const categoryController = new CategoryController()
const mangaController = new MangaController()

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, categoryController.findAll)
//   .post(
//     userController.authProtect,
//     restrictTo('add_category'),
//     sanitizeBodyFields('add'),
//     createCategory
//   )

router.get('/:id/manga', categoryController.findOneById)
// router.get('/:id/manga', mangaController.getMangaByCategory)

// router.use(userController.authProtect)
// router
//   .route('/:id')
//   .patch(
//     restrictTo('edit_category'),
//     validRequiredParams(),
//     sanitizeBodyFields('update'),
//     updateCategory
//   )
//   .delete(restrictTo('delete_category'), validRequiredParams(), deleteCategory)

export default router
