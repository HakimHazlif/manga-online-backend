import express from 'express'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import {
  createCategory,
  getAllCategories,
  updateCategory
} from '../controllers/category.controller'
import { authProtect, restrictTo } from '../middlewares/protect.middleware'

const router = express.Router()

router
  .route('/')
  .get(getAllCategories)
  .post(
    authProtect,
    restrictTo('add_category'),
    sanitizeBodyFields('add'),
    createCategory
  )

router.route('/:id').patch(
  // authProtect,
  // restrictTo('edit_category'),
  validRequiredParams(),
  sanitizeBodyFields('update'),
  updateCategory
)

export default router
