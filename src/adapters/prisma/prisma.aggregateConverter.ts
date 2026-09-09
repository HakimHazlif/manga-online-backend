import { aggregateOperators } from '../../core/aggergates'
import {
  AggregateConfig,
  AggregateOptions
} from '../../core/ports/AggregateOptions'
import { PrismaGroupByArgs } from './prisma.args'
import { PrismaConverter } from './prisma.converter'

export class PrismaAggregateConverter extends PrismaConverter {
  convertAggregate(options: AggregateOptions): PrismaGroupByArgs {
    const args: PrismaGroupByArgs = { by: options.groupBy }

    if (options.where) {
      args.where = this.convertWhere(options.where)
    }

    aggregateOperators.forEach((op) => {
      if (options[op]) {
        args[`_${op}`] = this.simplifyAggregate(options[op])
      }
    })

    return args
  }

  private simplifyAggregate(aggergate: AggregateConfig): Record<string, true> {
    return Object.keys(aggergate).reduce(
      (acc: Record<string, true>, key: string) => {
        acc[key] = true
        return acc
      },
      {}
    )
  }
}
