import express from 'express'

import {
  sanitizeBodyFields,
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import { authController, userController } from '../config/instances'
import {
  setFilter,
  setPaginationSortation,
  setUserFilter
} from '../middlewares/query.middleware'
import { UpdateUserDto } from '../dtos/user/update-user.dto'

const router = express.Router()

// updateMyAccout, deleteMyAccount, findMyAcount
router.use(authController.authProtect)

router.get('/my-account', userController.findOwnAccount)
router.patch(
  '/my-account/update',
  validateBodyDto(UpdateUserDto),
  userController.updateOwnAccount
)
router.delete('/my-account/delete', userController.deleteOwnAccount)

router.use(restrictTo('view_users', 'edit_users', 'delete_users'))

router.get(
  '/',
  setUserFilter,
  setPaginationSortation,
  userController.findAllUser
)

router
  .route('/:id')
  .get(validRequiredParams(), userController.findUser)
  .patch(validRequiredParams(), userController.deleteUser)
  .delete(validRequiredParams(), userController.deleteUserCompletely)

export default router
