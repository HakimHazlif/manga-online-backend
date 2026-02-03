import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import {
  authController,
  avatarUploader,
  userController
} from '../config/instances'
import {
  setPaginationSortation,
  setUserFilter
} from '../middlewares/query.middleware'
import { UpdateProfileDto } from '../dtos/user/update-profile.dto'
import { permissionController } from '../features/permission/permission.module'

const router = express.Router()

// updateMyAccout, deleteMyAccount, findMyAcount
router.use(authController.authProtect)

router.get('/me', userController.findOwnAccount)
router.patch(
  '/me/update',
  avatarUploader.uploadUserAvatar,
  avatarUploader.resizeUserAvatar,
  validateBodyDto(UpdateProfileDto),
  userController.updateOwnProfile
)
router.delete('/me/delete', userController.deleteOwnAccount)

router.use(
  permissionController.restrictTo('view_users', 'edit_users', 'delete_users')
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
