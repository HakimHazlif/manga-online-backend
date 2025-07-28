import express from 'express'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import {
  createCategory,
  deleteCategory,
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

router.use(authProtect)
router
  .route('/:id')
  .patch(
    restrictTo('edit_category'),
    validRequiredParams(),
    sanitizeBodyFields('update'),
    updateCategory
  )
  .delete(restrictTo('delete_category'), validRequiredParams(), deleteCategory)

export default router
