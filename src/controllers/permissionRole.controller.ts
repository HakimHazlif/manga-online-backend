import { permissionRoleService } from '../config/instances'
import { PermissionRole } from '../entities/permissionRole.entity'
import { PermissionRoleService } from '../services/permissionRole.service'
import catchAsync from '../utils/catchAsync'
import { BaseController } from '../core/base.controller'

export class PermissionRoleController extends BaseController<
  PermissionRole,
  PermissionRoleService
> {
  constructor() {
    super(permissionRoleService)
  }

  addPermissionToRole = catchAsync(async (req, res, next) => {
    const { roleId } = res.locals
    const { permissionId } = req.body

    const permissionResult = await this.service.createOne({
      permissionId,
      roleId
    })

    res.status(201).json({
      status: 'success',
      data: permissionResult
    })
  })

  deletePermissionFromRole = catchAsync(async (req, res, next) => {
    const { roleId } = res.locals
    const { permissionId } = req.body

    await this.service.deleteBy({ permissionId, roleId })

    res.sendStatus(204)
  })
}
