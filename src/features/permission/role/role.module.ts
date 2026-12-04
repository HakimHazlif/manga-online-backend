import { composer } from '../../../config/ormModule'
import { RolesController } from './role.controller'
import { RolesService } from './role.service'

const {
  service: roleService,
  controller: roleController,
  repository: roleRepository
} = composer.createModule('Role', RolesService, RolesController)

export { roleService, roleController, roleRepository }
