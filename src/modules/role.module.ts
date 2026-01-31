import { ormConfiguration } from '../config/db'
import { RolesController } from '../controllers/role.controller'
import { RolesService } from '../services/role.service'

const { service: roleService, controller: roleController } =
  ormConfiguration.createModule('Author', RolesService, RolesController)

export { roleService, roleController }
