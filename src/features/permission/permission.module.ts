import ormModule from '../../config/ormModule'
import { PermissionController } from './permissions.controller'
import { PermissionsService } from './permissions.service'

const { service: permissionService, controller: permissionController } =
  ormModule.createModule('Permission', PermissionsService, PermissionController)

export { permissionService, permissionController }
