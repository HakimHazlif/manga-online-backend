import { ObjectLiteral, SelectQueryBuilder } from 'typeorm'
import { InClause, LikeClause, WhereClause } from './clause.class'

export interface filterQuery extends Object {}

export class Filter {
  private readonly operatorsMap = new Map(
    Object.entries({
      eq: '=',
      ne: '!=',
      lt: '<',
      lte: '<=',
      gt: '>',
      gte: '>=',
      contains: 'LIKE',
      in: 'IN'
    })
  )
  obj: { where: string; value: filterQuery }[] = []
  // whereClause: string[] = []
  // values: filterQuery[] = []

  private readonly squareBracketsRegex = /^([^\[]+)\[([^\]]+)\]$/

  constructor(
    private readonly table: string,
    private readonly filters: filterQuery
  ) {}

  private buildWhereClause(andWhere: string, value: filterQuery): void {
    this.obj.push({
      where: andWhere,
      value
    })
    console.log(this.obj)
  }

  giveWhereClause(): { where: string; value: filterQuery }[] {
    Object.entries(this.filters).forEach(([key, value]) => {
      const match = key.match(this.squareBracketsRegex) // from query like name[ne], releaseDate=[gte]2010

      const realKey = match ? match[1] : key
      const n = match ? match[2] : ''
      console.log(match)
      const op: string = match ? (this.operatorsMap.get(match[2]) ?? '=') : '='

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
