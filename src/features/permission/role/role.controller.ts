import { RolesService } from './role.service'
import AppError from '../../../utils/error/AppError'
import catchAsync from '../../../utils/catchAsync'
import { IRole } from './role.interface'
import { BaseController } from '../../../core/controllers/base.controller'

export class RolesController extends BaseController<IRole, RolesService> {
  constructor(rolesService: RolesService) {
    super(rolesService)
  }

  validRoleParam = catchAsync(async (req, res, next) => {
    const { role } = req.params

    const [rolesRows] = await this.service.findAll()

    const roles = rolesRows.map((row) => row.slug)
    if (!roles.includes(role))
      return next(
        new AppError(
          `يجب أن يكون الدور واحدا من القيم (${roles.join(', ')})`,
          400
        )
      )

    const roleId = rolesRows.find((row) => row.slug === role)?.id ?? 4

    res.locals.roleId = roleId
    next()
  })

  getRoleIdOf = (roleName: 'Admin' | 'User' | 'Guest') =>
    catchAsync(async (req, res, next) => {
      const role: IRole = await this.service.findOneBy({
        where: { name: roleName }
      })

      if (!role) return next(new AppError(`The ${roleName} was not found`, 404))

      res.locals.roleId = role.id
      next()
    })
}
