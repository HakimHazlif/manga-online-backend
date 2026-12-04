import { composer, ormModule } from '../../config/ormModule'
import { permissionRoleRepository } from './permissionRole/permissionRole.module'
import { PermissionController } from './permissions.controller'
import { PermissionsService } from './permissions.service'

const { service: permissionService, controller: permissionController } =
  composer.createModule(
    'Permission',
    PermissionsService,
    PermissionController,
    { injectIntoService: [permissionRoleRepository] }
  )

export { permissionService, permissionController }
