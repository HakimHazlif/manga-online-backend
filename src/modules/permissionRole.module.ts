import { ormConfiguration } from '../config/db'
import { PermissionRoleController } from '../controllers/permissionRole.controller'
import { PermissionRoleService } from '../services/permissionRole.service'

const { service: permissionRoleService, controller: permissionRoleController } =
  ormConfiguration.createModule(
    'PermissionRole',
    PermissionRoleService,
    PermissionRoleController
  )

export { permissionRoleService, permissionRoleController }
