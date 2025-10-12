import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import {
  authController,
  permissionsController,
  userController
} from '../config/instances'
import {
  setPaginationSortation,
  setUserFilter
} from '../middlewares/query.middleware'
import { UpdateProfileDto, UpdateUserDto } from '../dtos/user/update-user.dto'
import { Avatar } from '../utils/Avatar.class'

const avatar = new Avatar()

const router = express.Router()

// updateMyAccout, deleteMyAccount, findMyAcount
router.use(authController.authProtect)

router.get('/my-account', userController.findOwnAccount)
router.patch(
  '/my-account/update',
  avatar.uploadUserAvatar,
  avatar.resizeUserAvatar,
  validateBodyDto(UpdateProfileDto),
  userController.updateOwnProfile
)
router.delete('/my-account/delete', userController.deleteOwnAccount)

router.use(
  permissionsController.restrictTo('view_users', 'edit_users', 'delete_users')
)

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
