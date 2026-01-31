import express from 'express'
import { authController } from '../config/instances'
import { permissionController } from '../modules/permission.module'
import { roleController } from '../modules/role.module'
import { permissionRoleController } from '../modules/permissionRole.module'

const router = express.Router()

router.use(authController.authProtect, permissionController.restrictTo())
router
  .route('/role/:role')
  .get(
    roleController.validRoleParam,
    permissionController.findPermissionsByRole
  )
  .post(
    roleController.validRoleParam,
    permissionRoleController.addPermissionToRole
  )
  .delete(
    roleController.validRoleParam,
    permissionRoleController.deletePermissionFromRole
  )

export default router
