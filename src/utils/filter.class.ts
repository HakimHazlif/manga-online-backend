import { InClause, LikeClause, WhereClause } from './clause.class'
import { sqlOperators } from './constants'
import { FilterQuery } from '../types/filterQuery'

export class Filter {
  private readonly operatorParamsMap = new Map(Object.entries(sqlOperators))
  obj: { where: string; value: FilterQuery }[] = []

  private readonly squareBracketsRegex = /^\[([^\]]+)\]([^\[]+)$/

  constructor(
    private readonly alias: string,
    private readonly filters: FilterQuery
  ) {}

  private buildWhereClause(andWhere: string, value: FilterQuery): void {
    this.obj.push({
      where: andWhere,
      value
    })
  }

  private processValue(key: string, value: string): void {
    const match = value.match(this.squareBracketsRegex) // match "[ne]John"

    const op: string = match
      ? (this.operatorParamsMap.get(match[1]) ?? '=')
      : '='
    const actualValue = match ? match[2] : value
    const parameterSuffix = match ? match[1] : '' // e.g. 'lt', 'gt', 'ne'

    if (op === 'IN') {
      const clause = new InClause(
        this.alias,
        key,
        actualValue
      ).giveWhereClause()
      this.buildWhereClause(clause.andWhere, clause.value)
    } else if (op === 'LIKE') {
      const clause = new LikeClause(
        this.alias,
        key,
        actualValue
      ).giveWhereClause()
      this.buildWhereClause(clause.andWhere, clause.value)
    } else {
      const clause = new WhereClause(
        this.alias,
        key,
        `${key}${parameterSuffix}`,
        actualValue,
        op
      ).giveWhereClause()
      this.buildWhereClause(clause.andWhere, clause.value)
    }
  }

  giveWhereClause(): { where: string; value: FilterQuery }[] {
    Object.entries(this.filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        // ✅ split array into individual clauses e.g. ["[lt]2020", "[gt]2010"]
        value.forEach((v: string) => this.processValue(key, v))
      } else {
        this.processValue(key, value)
      }
    })

    return this.obj
  }
}
