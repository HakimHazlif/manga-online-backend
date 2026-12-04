import catchAsync from '../../utils/catchAsync'
import AppError from '../../utils/error/AppError'
import { PermissionsService } from './permissions.service'
import { IPermission } from './permission.interface'
import { BaseController } from '../../core/controllers/base.controller'
import { OkResponse } from '../../utils/response/OkResponse'

export class PermissionController extends BaseController<
  IPermission,
  PermissionsService
> {
  constructor(permissionsService: PermissionsService) {
    super(permissionsService)
  }

  findOwnPermissions = catchAsync(async (req, res, next) => {
    if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

    const roleId = req.user.roleId

    // `some` property is a prisma option
    const permissions = await this.service.readManyBy({
      where: { permissionRoles: { some: { roleId } } },
      select: { name: true, displayName: true, id: true }
    })

    new OkResponse(res, permissions).send()
  })

  findPermissionsByRole = catchAsync(async (req, res, next) => {
    const { roleId } = res.locals
    const { role } = req.params

    const permissions = await this.service.readManyBy({
      where: { permissionRoles: { roleId } },
      select: { name: true, displayName: true, id: true }
    })

    if (
      !permissions ||
      (Array.isArray(permissions) && permissions.length === 0)
    )
      return next(new AppError(`لم يتم العثور على أي صلاحيات لـ ${role}`, 404))

    new OkResponse(res, permissions).send()
  })

  restrictTo = (...permissionNames: string[]) =>
    catchAsync(async (req, res, next) => {
      if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

      const roleName = req.user.role.name
      const roleId = req.user.roleId

      // admin has all permissions
      // TODO: add the Role enum
      if (roleName === 'ADMIN') return next() // of course he can't create a comment or rely on behalf of someone else

      // guest have no permission
      // TODO: GUEST role should be unchangeable like 'ADMIN' and 'USER'
      if (roleName === 'GUEST' || permissionNames.length === 0)
        return next(new AppError('ليس لديك الصلاحية للقيام بهذا الإجراء', 403))

      const permissionRows = await this.service.isRoleHasPermissions(
        roleId,
        permissionNames
      )

      if (!permissionRows || !permissionRows.length) {
        return next(new AppError('ليس لديك الصلاحية للقيام بهذا الإجراء', 403))
      }

      req.permissions = permissionRows
      next()
    })
}
