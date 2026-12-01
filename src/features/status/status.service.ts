import { IStatus } from './status.interface'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { BaseService } from '../../core/services/base.service'
import { SelectConfig } from '../../core/ports/RepositoryOptions'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { statusSelector } from '../../adapters/prisma/selectors/status.selector'

export class StatusService extends BaseService<IStatus> {
  constructor(protected readonly statusRepository: IBaseRepository<IStatus>) {
    const selectStatus: SelectConfig<IStatus> = {
      ...commonSelector,
      ...statusSelector
    }
    super(statusRepository, selectStatus, 'status')
  }
}
