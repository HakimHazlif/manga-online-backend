import express from 'express'
import { avatarUploader } from '../../config/instances'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { UpdateUserStatusDto } from './dto/update-user-status.dto'
import { FindUserParams } from './dto/find-user.params'
import { permissionController } from '../permission/permission.module'
import { validateFilterDto } from '../../middlewares/queries/validateFilterDto.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { userController } from './user.module'
import { authController } from './auth/auth.module'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { userSortingParams } from './dto/sortUserParams.dto'
import { transformUserFilter } from './utils/transformUserFilter'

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

// Dashboard. Each action has its own permission: seeing the list, changing a
// status and deleting are three different rights. The ADMIN role is protected
// in the service, whatever the permission.
router.get(
  '/',
  permissionController.restrictTo('view_users'),
  validateFilterDto(FindUserParams, transformUserFilter),
  applyPagination,
  applySortingParams(userSortingParams),
  userController.findManageable
)

router.get(
  '/:id',
  permissionController.restrictTo('view_users'),
  validRequiredParams(),
  userController.findManageableUser
)

router.patch(
  '/:id/status',
  permissionController.restrictTo('edit_users'),
  validRequiredParams(),
  validateBodyDto(UpdateUserStatusDto),
  userController.updateStatus
)

router.delete(
  '/:id',
  permissionController.restrictTo('delete_users'),
  validRequiredParams(),
  userController.deleteUserCompletely
)

export default router
