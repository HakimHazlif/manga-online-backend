import express from 'express'
import { permissionController } from './permission.module'
import { roleController } from './role/role.module'
import { permissionRoleController } from './permissionRole/permissionRole.module'
import { authController } from '../user/auth/auth.module'

const router = express.Router()

router.use(
  authController.authProtect,
  permissionController.restrictTo(
    'read_pemissions',
    'bind_permission',
    'unbind_permission'
  )
)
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
