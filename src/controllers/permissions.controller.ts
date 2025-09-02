import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'
import { BaseController } from '../core/base.controller'
import { Permissions } from '../entities/permissions.entity'
import { PermissionsService } from '../services/permissions.service'
import { OkResponse } from '../utils/successfulResponse.class'

export class PermissionController extends BaseController<
  Permissions,
  PermissionsService
> {
  constructor(permissionsService: PermissionsService) {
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

    new OkResponse(res, permissions).send()
  })

  restrictTo = (...permissionNames: string[]) =>
    catchAsync(async (req, res, next) => {
      const roleId = Number(req?.user?.roleId) ?? 4

      // admin has all permissions
      if (roleId === 1) return next() // of course he can't create a comment or rely on behalf of someone else

      // guest have no permission
      if (roleId === 4 || permissionNames.length === 0)
        return next(new AppError('ليس لديك الصلاحية للقيام بهذا الإجراء', 403))

      const permissionRows = await this.service.findPermissionByRoleId(
        roleId,
        permissionNames
      )

      if (!permissionRows) {
        return next(
          new AppError(
            `You don't have a permission to accomplish this action`,
            403
          )
        )
      }

      next()
    })
}
