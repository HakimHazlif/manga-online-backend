import { aggregateOperators } from '../../core/aggergates'
import {
  AggregateConfig,
  AggregateOptions
} from '../../core/ports/AggregateOptions'
import { AggregateResult, Primitive } from '../../core/ports/args'
import { PrismaGroupByArgs } from './prisma.args'
import { PrismaConverter } from './prisma.converter'

type PrismaAggregateArgs = Omit<PrismaGroupByArgs, 'by'> & {
  by?: string | string[]
}

export class PrismaAggregateConverter extends PrismaConverter {
  convertAggregate<T>(options: AggregateOptions<T>): PrismaAggregateArgs {
    const args: PrismaAggregateArgs = {}

    if (options.groupBy) {
      args.by = options.groupBy
    }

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

  private simplifyAggregate<T>(
    aggergate: AggregateConfig<T>
  ): Record<string, true> {
    return Object.keys(aggergate).reduce(
      (acc: Record<string, true>, key: string) => {
        acc[key] = true
        return acc
      },
      {}
    )
  }

  public buildAggregateResult<T>(
    row: Record<string, unknown>,
    options: AggregateOptions<T>
  ): AggregateResult {
    const result: AggregateResult = {}

    if (options.groupBy) {
      for (const field of options.groupBy) {
        const value = row[field]
        if (this.isPrimitive(value)) {
          result[field] = value
        }
      }
    }

    for (const op of aggregateOperators) {
      if (options[op])
        Object.entries(options[op]).forEach(([key, value]) => {
          const rowOp = row[`_${op}`]

          // Type guard: check if it's an object
          const extracted =
            rowOp && typeof rowOp === 'object' && !Array.isArray(rowOp)
              ? ((rowOp as Record<string, Primitive>)[key] ?? null)
              : null

          if (
            typeof value === 'object' &&
            value !== null &&
            'AS' in value &&
            typeof value.AS === 'string'
          ) {
            result[value.AS] = extracted
          } else {
            result[`${op}_${key}`] = extracted
          }
        })
    }

    return result
  }

  private isPrimitive(value: unknown): value is Primitive {
    return (
      value === null ||
      value === undefined ||
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      typeof value === 'bigint'
    )
  }
}
