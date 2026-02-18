import { composer } from '../../../config/ormModule'
import { RolesController } from './role.controller'
import { RolesService } from './role.service'

const { service: roleService, controller: roleController } =
  composer.createModule('Role', RolesService, RolesController)

export { roleService, roleController }
