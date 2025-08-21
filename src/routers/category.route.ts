import express from 'express'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'

import { restrictTo } from '../middlewares/protect.middleware'
import { AuthController } from '../controllers/auth.controller'
import { CategoryController } from '../controllers/category.controller'
import { MangaController } from '../controllers/manga.controller'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'

const authController = new AuthController()
const categoryController = new CategoryController()
const mangaController = new MangaController()

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, categoryController.findAll)
  .post(
    authController.authProtect,
    restrictTo('add_category'),
    sanitizeBodyFields('add', ['manga']),
    categoryController.creat
  )

router.get('/:id/manga', validRequiredParams(), categoryController.findOneById)

router.use(authController.authProtect)
router
  .route('/:id')
  .patch(
    restrictTo('edit_category'),
    validRequiredParams(),
    sanitizeBodyFields('update', ['manga']),
    categoryController.update
  )
  .delete(
    restrictTo('delete_category'),
    validRequiredParams(),
    categoryController.delete
  )

export default router
