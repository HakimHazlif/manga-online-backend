import express from 'express'
import {
  addPermissionForRole,
  getPermissionsByRole,
  validRoleParam
} from '../controllers/permissions.controller'

const router = express.Router()

router
  .route('/role/:role')
  .get(validRoleParam, getPermissionsByRole)
  .post(validRoleParam, addPermissionForRole)

export default router
