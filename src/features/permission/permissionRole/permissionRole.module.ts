import { ormConfiguration } from '../../../config/db'
import { PermissionRoleController } from './permissionRole.controller'
import { PermissionRoleService } from './permissionRole.service'

const { service: permissionRoleService, controller: permissionRoleController } =
  ormConfiguration.createModule(
    'PermissionRole',
    PermissionRoleService,
    PermissionRoleController
  )

export { permissionRoleService, permissionRoleController }
