import ormModule from '../../../config/ormModule'
import { RolesController } from './role.controller'
import { RolesService } from './role.service'

const { service: roleService, controller: roleController } =
  ormModule.createModule('Role', RolesService, RolesController)

export { roleService, roleController }
