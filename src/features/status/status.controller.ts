import { StatusService } from './status.service.js'
import { IStatus } from './status.interface'
import { BaseController } from '../../core/controllers/base.controller'
import catchAsync from '../../utils/catchAsync.js'
import { OkResponse } from '../../utils/response/OkResponse.js'

export class StatusController extends BaseController<IStatus, StatusService> {
  constructor(statusService: StatusService) {
    super(statusService)
  }

  findAll = catchAsync(async (req, res, next) => {
    const statuses = await this.service.findStatuses()

    new OkResponse(res, statuses).send()
  })
}
