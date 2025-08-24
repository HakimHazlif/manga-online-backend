import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'
import { BaseController } from '../core/base.controller'
import { Permissions } from '../entities/permissions.entity'
import { PermissionsService } from '../services/permissions.service'
import { permissionsService } from '../config/instances'

export class PermissionController extends BaseController<
  Permissions,
  PermissionsService
> {
  constructor() {
    super(permissionsService, 'permissionRoles')
  }

  findPermissionsByRole = catchAsync(async (req, res, next) => {
    const { roleId } = res.locals
    const { role } = req.params

    const permissions = await this.service.findManyBy({
      permissionRoles: { roleId }
    })

    if (
      !permissions ||
      (Array.isArray(permissions) && permissions.length === 0)
    )
      return next(new AppError(`No permission for ${role} found`, 404))

    res.status(200).json({
      status: 'success',
      data: {
        permissions
      }
    })
  })
}
