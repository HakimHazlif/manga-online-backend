import express from 'express'
import { deletePermissionFromRole } from '../controllers/permissions.controller'
import { restrictTo } from '../middlewares/protect.middleware'
import {
  authController,
  permissionRoleController,
  permissionsController,
  rolesController
} from '../config/instances'

const router = express.Router()

router.use(authController.authProtect, restrictTo())
router
  .route('/role/:role')
  .get(
    rolesController.validRoleParam,
    permissionsController.findPermissionsByRole
  )
  .post(
    rolesController.validRoleParam,
    permissionRoleController.addPermissionToRole
  )
  .delete(
    rolesController.validRoleParam,
    permissionRoleController.deletePermissionFromRole
  )

export default router
