import { BaseController } from '../../../core/controllers/base.controller'
import catchAsync from '../../../utils/catchAsync'
import { CreatedResponse } from '../../../utils/successfulResponse.class'
import { IPermissionRole } from './permissionRole.interface'
import { PermissionRoleService } from './permissionRole.service'

export class PermissionRoleController extends BaseController<
  IPermissionRole,
  PermissionRoleService
> {
  constructor(permissionRoleService: PermissionRoleService) {
    super(permissionRoleService)
  }

  addPermissionToRole = catchAsync(async (req, res, next) => {
    const { roleId } = res.locals
    const { permissionId } = req.body

    const permissionResult = await this.service.createOne({
      permissionId,
      roleId
    })

    new CreatedResponse(res, permissionResult).send()
  })

  deletePermissionFromRole = catchAsync(async (req, res, next) => {
    const { roleId } = res.locals
    const { permissionId } = req.body

    await this.service.deleteBy({ permissionId, roleId })

    res.sendStatus(204)
  })
}
