import { ormConfiguration } from '../../config/db'
import { PermissionController } from './permissions.controller'
import { PermissionsService } from './permissions.service'

const { service: permissionService, controller: permissionController } =
  ormConfiguration.createModule(
    'Permission',
    PermissionsService,
    PermissionController
  )

export { permissionService, permissionController }
