import express from 'express'
import { statusController } from './status.module'
import { authController } from '../user/auth/auth.module'
import { permissionController } from '../permission/permission.module'

const router = express.Router({ mergeParams: true })

router.get(
  '/',
  authController.authProtect,
  permissionController.restrictTo('read_manga_statuses'),
  statusController.findAll
)

export default router
