import express from 'express'
import {
  addOnePage,
  deleteOnePage,
  getPage,
  updateOnePage
} from '../controllers/pageController'
import { sanitizeBodyFields } from '../controllers/handleFactory'
import { authProtect } from '../controllers/AuthController'

const router = express.Router()

router.post('/', authProtect, sanitizeBodyFields('add'), addOnePage)
router
  .route('/:id')
  .get(getPage)
  .patch(
    authProtect,
    sanitizeBodyFields('update', ['chapter_id']),
    updateOnePage
  )
  .delete(authProtect, deleteOnePage)

export default router
