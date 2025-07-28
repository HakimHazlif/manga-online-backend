import express from 'express'
import {
  addPermissionToRole,
  deletePermissionFromRole,
  getPermissionsByRole,
  validRoleParam
} from '../controllers/permissions.controller'

const router = express.Router()

router
  .route('/role/:role')
  .get(validRoleParam, getPermissionsByRole)
  .post(validRoleParam, addPermissionToRole)
  .delete(validRoleParam, deletePermissionFromRole)

export default router
