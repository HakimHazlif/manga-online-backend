import { InClause, LikeClause, WhereClause } from './clause.class'
import { sqlOperators } from './constants'
import { FilterQuery } from '../types/filterQuery'

export class Filter {
  private readonly operatorParamsMap = new Map(Object.entries(sqlOperators))
  obj: { where: string; value: FilterQuery }[] = []

  private readonly squareBracketsRegex = /^([^\[]+)\[([^\]]+)\]$/

  constructor(
    private readonly table: string,
    private readonly filters: FilterQuery
  ) {}

  private buildWhereClause(andWhere: string, value: FilterQuery): void {
    this.obj.push({
      where: andWhere,
      value
    })
  }

  giveWhereClause(): { where: string; value: FilterQuery }[] {
    Object.entries(this.filters).forEach(([key, value]) => {
      const match = key.match(this.squareBracketsRegex) // from query like name[ne], releaseDate=[gte]2010

      const realKey = match ? match[1] : key
      const n = match ? match[2] : ''
      const op: string = match
        ? (this.operatorParamsMap.get(match[2]) ?? '=')
        : '='

      if (op === 'IN') {
        const clause = new InClause(
          this.table,
          realKey,
          value
        ).giveWhereClause()
        this.buildWhereClause(clause.andWhere, clause.value)
      } else if (op === 'LIKE') {
        const clause = new LikeClause(
          this.table,
          realKey,
          value
        ).giveWhereClause()

        this.buildWhereClause(clause.andWhere, clause.value)
      } else {
        const clause = new WhereClause(
          this.table,
          realKey,
          `${realKey}${n}`,
          value,
          op
        ).giveWhereClause()
        this.buildWhereClause(clause.andWhere, clause.value)
      }
    })

    return this.obj
  }
}
