import { rolesService } from '../config/instances'
import { Roles } from '../entities/roles.entity'
import { RolesService } from '../services/role.service'
import AppError from '../utils/appError.class'
import catchAsync from '../utils/catchAsync'
import { BaseController } from '../core/base.controller'

export class RolesController extends BaseController<Roles, RolesService> {
  constructor(roleService: RolesService) {
    super(rolesService)
  }

  validRoleParam = catchAsync(async (req, res, next) => {
    const { role } = req.params

    const [rolesRows] = await this.service.findAll()

    const roles = rolesRows.map((row) => row.slug)
    if (!roles.includes(role))
      return next(
        new AppError(
          `Bad request: role must be one of these values (${roles.join(', ')})`,
          400
        )
      )

    const roleId = rolesRows.find((row) => row.slug === role)?.id ?? 4

    res.locals.roleId = roleId
    next()
  })
}
