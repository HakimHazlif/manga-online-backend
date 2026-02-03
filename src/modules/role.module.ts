import { ormConfiguration } from '../config/db'
import { RolesController } from '../controllers/role.controller'
import { RolesService } from '../services/role.service'

const { service: roleService, controller: roleController } =
  ormConfiguration.createModule('Role', RolesService, RolesController)

export { roleService, roleController }
