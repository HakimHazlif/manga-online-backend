import { ormConfiguration } from '../config/db'
import { PermissionController } from '../controllers/permissions.controller'
import { PermissionsService } from '../services/permissions.service'

const { service: permissionService, controller: permissionController } =
  ormConfiguration.createModule(
    'Permission',
    PermissionsService,
    PermissionController
  )

export { permissionService, permissionController }
