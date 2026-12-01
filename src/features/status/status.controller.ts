import { StatusService } from './status.service.js'
import { IStatus } from './status.interface'
import { BaseController } from '../../core/controllers/base.controller'

export class StatusController extends BaseController<IStatus, StatusService> {
  constructor(statusService: StatusService) {
    super(statusService)
  }
}
