import { prisma } from '../../adapters/prisma/prisma'
import { composer } from '../../config/ormModule'
import { StatusController } from './status.controller'
import { StatusService } from './status.service'

// "Add this property `Status: IBaseRepository<IStatus>` to the RepoRegistry interface in `src/core/ports/RepoRegistry.d.ts`"

const {
  repository: statusRepository,
  service: statusService,
  controller: statusController
} = composer.createModule('Status', StatusService, StatusController, {
  injectIntoService: [prisma]
})

export { statusRepository, statusService, statusController }
