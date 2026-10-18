import express from 'express'
import { avatarUploader } from '../../config/instances'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { permissionController } from '../permission/permission.module'
import { setUserFilter } from '../../middlewares/queries/setUserFilter.middleware'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { userController } from './user.module'
import { authController } from './auth/auth.module'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { SortUserParams, userSortingParams } from './dto/sortUserParams.dto'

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
  permissionController.restrictTo('view_users', 'edit_user', 'delete_user')
)

router.get(
  '/',
  setUserFilter,
  applyPagination,
  applySortingParams(userSortingParams),
  userController.findAllUser
)

router
  .route('/:id')
  .get(validRequiredParams(), userController.findUser)
  .patch(validRequiredParams(), userController.deleteUser)
  .delete(validRequiredParams(), userController.deleteUserCompletely)

export default router
