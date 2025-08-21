import express from 'express'
import {
  addPermissionToRole,
  deletePermissionFromRole,
  getPermissionsByRole,
  validRoleParam
} from '../controllers/permissions.controller'
import { restrictTo } from '../middlewares/protect.middleware'
import { AuthController } from '../controllers/auth.controller'

const authController = new AuthController()

const router = express.Router()

router.use(authController.authProtect, restrictTo())
router
  .route('/role/:role')
  .get(validRoleParam, getPermissionsByRole)
  .post(validRoleParam, addPermissionToRole)
  .delete(validRoleParam, deletePermissionFromRole)

export default router
