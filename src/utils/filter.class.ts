import { InClause, LikeClause, WhereClause } from './clause.class'
import { sqlOperators } from './constants'
import { FilterQuery } from '../types/filterQuery'
import { OperatorValue } from '../core/constants/OperatorValue.type'
import { Op } from '../core/constants/Operators'
import { WhereCondition } from '../core/ports/FindOptions'
import { toSnakeCase } from './helperFuns'

export class QueriesFilter {
  private readonly operatorParamsMap = new Map(Object.entries(sqlOperators))
  obj: { where: string; value: FilterQuery }[] = []

  private readonly squareBracketsRegex = /^\[([^\]]+)\]([^\[]+)$/

  private rawWhere: string = ''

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
      notIn: (v) => Op.notIn(v.split(',')),
      contains: (v) => Op.like(v),
      isNull: () => Op.isNull(),
      isNotNull: () => Op.isNotNull()
    }

  constructor(private readonly filters: FilterQuery) {}

  private parseValue(rawValue: string): {
    opKey: string | null
    actualValue: string
  } {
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

  giveWhereClause(): WhereCondition {
    const result: WhereCondition = {}

    Object.entries(this.filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        // ✅ split array into individual clauses e.g. ["[lt]2020", "[gt]2010"]
        const condition = value.map((v: string) => {
          const { opKey, actualValue } = this.parseValue(v)
          return this.buildOperatorValue(opKey, actualValue)
        })

        result[key] = condition.length === 1 ? condition[0] : { AND: condition }
      } else {
        const { opKey, actualValue } = this.parseValue(value)
        result[key] = this.buildOperatorValue(opKey, actualValue)
      }
    })

    return result
  }

  giveRawWhereClause(alias: string = ''): {
    clause: string
    parameters: any[]
  } {
    const parts: string[] = []
    const parameters: any[] = []

    Object.entries(this.filters).forEach(([key, value]) => {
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
