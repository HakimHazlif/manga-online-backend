import {
  AggregateConfig,
  AggregateOptions
} from '../../core/ports/AggregateOptions'
import { PrismaConverter, PrismaFindArgs } from './prisma.converter'

export interface PrismaAggregateArgs
  extends Omit<PrismaFindArgs, 'select' | 'include'> {
  _count?: Record<string, any>
  _avg?: Record<string, any>
  _sum?: Record<string, any>
  _min?: Record<string, any>
  _max?: Record<string, any>
}

export class PrismaAggregateConverter extends PrismaConverter {
  convert(options: AggregateOptions): PrismaAggregateArgs {
    const args: PrismaAggregateArgs = {}

    if (options.where) {
      args.where = this.convertWhere(options.where)
    }

    if (options.orderBy) {
      args.orderBy = this.convertOrderBy(options.orderBy)
    }

    if (options.skip !== undefined) args.skip = options.skip
    if (options.take !== undefined) args.take = options.take

    if (options.count) {
      args._count = this.convertCount(options.count)
    }

    if (options.average) {
      args._avg = options.average
    }

    if (options.sum) {
      args._sum = options.sum
    }

    if (options.min) {
      args._min = options.min
    }

    if (options.max) {
      args._max = options.max
    }

    return args
  }

  private convertCount(count: AggregateConfig): Record<string, boolean> {
    return Object.entries(count).reduce((acc, [key, value]) => {
      if (key === 'ALL') return { ...acc, _all: value }

      return { ...acc, [key]: value }
    }, {})
  }
}
