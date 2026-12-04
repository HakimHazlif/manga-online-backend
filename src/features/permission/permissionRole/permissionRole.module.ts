import { composer } from '../../../config/ormModule'
import { PermissionRoleController } from './permissionRole.controller'
import { PermissionRoleService } from './permissionRole.service'

const {
  service: permissionRoleService,
  controller: permissionRoleController,
  repository: permissionRoleRepository
} = composer.createModule(
  'PermissionRole',
  PermissionRoleService,
  PermissionRoleController
)

export {
  permissionRoleService,
  permissionRoleController,
  permissionRoleRepository
}
