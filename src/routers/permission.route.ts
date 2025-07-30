import express from 'express'
import {
  addPermissionToRole,
  deletePermissionFromRole,
  getPermissionsByRole,
  validRoleParam
} from '../controllers/permissions.controller'
import { authProtect, restrictTo } from '../middlewares/protect.middleware'

const router = express.Router()

router.use(authProtect, restrictTo())
router
  .route('/role/:role')
  .get(validRoleParam, getPermissionsByRole)
  .post(validRoleParam, addPermissionToRole)
  .delete(validRoleParam, deletePermissionFromRole)

export default router
