import { OperatorValue } from '../core/constants/OperatorValue.type'
import { Op } from '../core/constants/Operators'
import { WhereCondition } from '../core/ports/RepositoryOptions'
import { toSnakeCase } from './helperFuns'
import { FilterParams } from '../common/filter.params'

// TODO: remove this class:
// we will use strict queries instead of dynamic ones.
export class QueriesFilter {
  // obj: { where: string; value: BaseFilterParams }[] = []

  private readonly squareBracketsRegex = /^\[([^\]]+)\]([^\[]+)$/

  private readonly operatorMap: Record<string, (value: any) => OperatorValue> =
    {
      eq: (v) => Op.equal(v),
      ne: (v) => Op.not(v),
      gt: (v) => Op.greatThan(v),
      gte: (v) => Op.graetThanOrEqual(v),
      lt: (v) => Op.lessThan(v),
      lte: (v) => Op.lessThanOrEqual(v),
      like: (v) => Op.like(v),
      ilike: (v) => Op.ilike(v),
      in: (v) => Op.in(v.split(',')),
      notIn: (v) => Op.notIn(v.split(','))
    }

  constructor() {}

  private parseValue(rawValue: unknown): {
    opKey: string | null
    actualValue: string
  } {
    if (typeof rawValue !== 'string')
      return {
        opKey: null,
        actualValue: String(rawValue)
      }

    const match = rawValue.match(this.squareBracketsRegex)
    return {
      opKey: match ? match[1] : null,
      actualValue: match ? match[2] : rawValue
    }
  }

  private buildOperatorValue(
    opKey: string | null,
    actaulValue: string
  ): OperatorValue {
    if (!opKey || !this.operatorMap[opKey]) return Op.equal(actaulValue)

    return this.operatorMap[opKey](actaulValue)
  }

  giveWhere<T>(filters: FilterParams<T>): WhereCondition<T> {
    return Object.keys(filters).reduce((result, key) => {
      const value = filters[key as keyof T]

      if (Array.isArray(value)) {
        const condition = value.map((v: string) => {
          const { opKey, actualValue } = this.parseValue(v)

          return this.buildOperatorValue(opKey, actualValue)
        })

        return {
          ...result,
          [key]: condition.length === 1 ? condition[0] : { AND: condition }
        }
      }

      const { opKey, actualValue } = this.parseValue(value)

      return {
        ...result,
        [key]: this.buildOperatorValue(opKey, actualValue)
      }
    }, {})
  }

  giveRawWhereClause<T>(
    filters: FilterParams<T>,
    alias: string = ''
  ): {
    clause: string
    parameters: any[]
  } {
    const parts: string[] = []
    const parameters: any[] = []

    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        const subParts: string[] = []
        value.forEach((v: string) => {
          const { opKey, actualValue } = this.parseValue(v)
          const { sql, param } = this.buildRawClause(
            key,
            opKey,
            actualValue,
            alias
          )
          subParts.push(sql)
          parameters.push(...param)
        })
        parts.push(`(${subParts.join(' AND ')})`)
      } else {
        const { opKey, actualValue } = this.parseValue(value)
        const { sql, param } = this.buildRawClause(
          key,
          opKey,
          actualValue,
          alias
        )
        parts.push(sql)
        parameters.push(...param)
      }
    })

    return {
      clause: parts.join(' AND '),
      parameters
    }
  }

  private buildRawClause(
    key: string,
    opKey: string | null,
    actualValue: string,
    alias: string = ''
  ): { sql: string; param: any[] } {
    switch (opKey) {
      case 'gt':
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} > ?`,
          param: [actualValue]
        }
      case 'gte':
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} >= ?`,
          param: [actualValue]
        }
      case 'lt':
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} < ?`,
          param: [actualValue]
        }
      case 'lte':
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} <= ?`,
          param: [actualValue]
        }
      case 'ne':
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} != ?`,
          param: [actualValue]
        }
      case 'like':
      case 'contains':
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} LIKE ?`,
          param: [`%${actualValue}%`]
        }
      case 'ilike':
        return {
          sql: `LOWER(${this.addAlias(alias)}${toSnakeCase(key)}) LIKE LOWER(?)`,
          param: [`%${actualValue}%`]
        }
      case 'isNull':
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} IS NULL`,
          param: []
        }
      case 'isNotNull':
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} IS NOT NULL`,
          param: []
        }
      case 'in':
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} IN (?)`,
          param: [actualValue.split(',')]
        }
      case 'notIn':
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} NOT IN (?)`,
          param: [actualValue.split(',')]
        }
      default:
        return {
          sql: `${this.addAlias(alias)}${toSnakeCase(key)} = ?`,
          param: [actualValue]
        }
    }
  }

  private addAlias(alias: string): string {
    return alias ? `${alias}.` : ''
  }
}
