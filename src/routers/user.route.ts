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
import { Avatar } from '../utils/ImageUploader.class'
import { UpdateProfileDto } from '../dtos/user/update-profile.dto'

const avatar = new Avatar()

const router = express.Router()

// updateMyAccout, deleteMyAccount, findMyAcount
router.use(authController.authProtect)

router.get('/me', userController.findOwnAccount)
router.patch(
  '/me/update',
  avatar.uploadUserAvatar,
  avatar.resizeUserAvatar,
  validateBodyDto(UpdateProfileDto),
  userController.updateOwnProfile
)
router.delete('/me/delete', userController.deleteOwnAccount)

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
