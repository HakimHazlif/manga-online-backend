import { InClause, LikeClause, WhereClause } from './clause.class'
import { sqlOperators } from './constants'
import { FilterQuery } from '../types/filterQuery'
import { OperatorValue } from '../core/constants/OperatorValue.type'
import { Op } from '../core/constants/Operators'
import { WhereCondition } from '../core/ports/FindOptions'

export class QueriesFilter {
  private readonly operatorParamsMap = new Map(Object.entries(sqlOperators))
  obj: { where: string; value: FilterQuery }[] = []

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
}
