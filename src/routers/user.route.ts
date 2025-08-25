import express from 'express'
import {
  deleteUser,
  getAllUser,
  getUser,
  updateUser
} from '../controllers/user.controller'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import { authController } from '../config/instances'

const router = express.Router()

router.use(
  authController.authProtect,
  restrictTo('view_users', 'edit_users', 'delete_users')
)

router.get('/', getAllUser)
router
  .route('/:id')
  .get(validRequiredParams(), getUser)
  .patch(validRequiredParams(), sanitizeBodyFields(['last_login']), updateUser) // make sure the last_login must be camallCase or not
  .delete(validRequiredParams(), deleteUser)

export default router
