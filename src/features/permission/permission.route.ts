import express from 'express'
import { permissionController } from './permission.module'
import { roleController } from './role/role.module'
import { permissionRoleController } from './permissionRole/permissionRole.module'
import { authController } from '../user/auth/auth.module'

const router = express.Router()

router.use(authController.authProtect)

router.get('/', permissionController.findOwnPermissions)

router
  .route('/role/:role')
  .get(
    roleController.validRoleParam,
    permissionController.restrictTo('read_pemissions'),
    permissionController.findPermissionsByRole
  )
  .post(
    roleController.validRoleParam,
    permissionController.restrictTo('read_pemissions', 'bind_permission'),
    permissionRoleController.addPermissionToRole
  )
  .delete(
    roleController.validRoleParam,
    permissionController.restrictTo('read_pemissions', 'unbind_permission'),
    permissionRoleController.deletePermissionFromRole
  )

export default router
