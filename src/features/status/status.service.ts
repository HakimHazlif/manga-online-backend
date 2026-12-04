import { IStatus } from './status.interface'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { BaseService } from '../../core/services/base.service'
import { SelectConfig } from '../../core/ports/RepositoryOptions'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { statusSelector } from '../../adapters/prisma/selectors/status.selector'
import { PrismaClient } from '../../../prisma/generated/prisma'

export class StatusService extends BaseService<IStatus> {
  constructor(
    protected readonly statusRepository: IBaseRepository<IStatus>,
    private readonly prisma: PrismaClient
  ) {
    const selectStatus: SelectConfig<IStatus> = {
      ...commonSelector,
      ...statusSelector
    }
    super(statusRepository, selectStatus, 'status')
  }

  async findStatuses(): Promise<(IStatus & { mangaCount: number })[]> {
    return this.cached('list', {}, async () => {
      const statuses = await this.prisma.status.findMany({
        select: {
          id: true,
          label: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              manga: true
            }
          }
        }
      })

      return statuses.map((status) => {
        const { _count, ...rest } = status
        return {
          ...(rest as IStatus),
          mangaCount: _count.manga
        }
      })
    })
  }
}
