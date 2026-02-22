import { composer, ormModule } from '../../config/ormModule'
import { PermissionController } from './permissions.controller'
import { PermissionsService } from './permissions.service'

const { service: permissionService, controller: permissionController } =
  composer.createModule(
    'Permission',
    PermissionsService,
    PermissionController,
    {
      injectIntoService: [ormModule]
    }
  )

export { permissionService, permissionController }
