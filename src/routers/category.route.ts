import express from 'express'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'

import { restrictTo } from '../middlewares/protect.middleware'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import { authController, categoryController } from '../config/instances'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, categoryController.findAll)
  .post(
    authController.authProtect,
    restrictTo('add_category'),
    sanitizeBodyFields(['manga']),
    categoryController.creat
  )

router.get('/:id/manga', validRequiredParams(), categoryController.findOneById)

router.use(authController.authProtect)
router
  .route('/:id')
  .patch(
    restrictTo('edit_category'),
    validRequiredParams(),
    sanitizeBodyFields(['manga']),
    categoryController.update
  )
  .delete(
    restrictTo('delete_category'),
    validRequiredParams(),
    categoryController.delete
  )

export default router
