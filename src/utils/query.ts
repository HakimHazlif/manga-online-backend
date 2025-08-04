import {
  Pool,
  PoolConnection,
  ResultSetHeader,
  RowDataPacket
} from 'mysql2/promise'
import { Filter, InsertBody, Operator, Value } from '../types/filter.type'
import { getOffsetByPageParam } from '../utils/helperFuns'
import AppError from './appError'

class Query<T> {
  excludedFields = ['page', 'sort', 'limit']
  operatorsMap = {
    eq: '=',
    ne: '!=',
    lt: '<',
    lte: '<=',
    gt: '>',
    gte: '>=',
    contains: 'LIKE',
    in: 'IN'
  }
  selectQuery = ''
  queryStrings: Filter & { sort?: string; page?: Value; limit?: Value } = {}
  selectClause = '*'
  sortClause = 'Order BY created_at DESC'
  whereClause = ''
  orClause = ''
  limitClause = 'LIMIT 20'
  offsetClause = 'OFFSET 0'
  valuesMap = new Map()
  values: (Value | Value[])[] = []
  isOne = false

  constructor(
    private table: string,
    private db: Pool | PoolConnection
  ) {}

  select(fields: string) {
    if (fields) this.selectClause = fields
    return this
  }

  where(filters: Filter) {
    this.queryStrings = { ...filters }
    this.buildWhereClause()
    return this
  }

  or(filters: Filter[]) {
    // or([{ color: 'red' }, { status: { contains: 'emergency' }]).or([id: {in: [1,2,3,4]}])
    const conditions: Value[] = []
    const orValues: (Value | Value[])[] = []

    filters.forEach((flt) => {
      const key = Object.keys(flt)[0]
      if (!this.excludedFields.includes(key)) {
        if (typeof flt === 'object') {
          for (const op in flt) {
            const value = flt[op] as Value | Value[]
            const sqlOp = this.operatorsMap[op as Operator]

            if (!sqlOp) continue

            const operation = this.handleOperation(op, key, value)
            conditions.push(operation.condition)
            orValues.push(operation.valueCluase)
          }
        } else {
          conditions.push(`${key} = ?`)
          orValues.push(flt)
        }
      }
    })

    this.orClause =
      this.whereClause && conditions.length
        ? ` OR (${conditions.join(' AND ')})`
        : ''
    this.valuesMap.set('or', orValues)

    return this
  } // it must use or method after where or filter method or /find/ methods
  // use or as many as you want

  private handleOperation(
    op: string,
    field: string,
    value: Value | Value[]
  ): { condition: string; valueCluase: Value | Value[] } {
    const sqlOp = this.operatorsMap[op as Operator]

    let condition: string
    let valueCluase: Value | Value[]

    if (op === 'contains') {
      condition = `${field} LIKE ?`
      valueCluase = `%${value}%`
    } else if (op === 'in') {
      const arr = Array.isArray(value)
        ? value
        : typeof value === 'string'
          ? value.split(',')
          : []
      condition = `${field} IN (?)`
      valueCluase = arr
    } else {
      condition = `${field} ${sqlOp || '='} ?`
      valueCluase = value
    }

    return { condition, valueCluase }
  }

  private buildWhereClause() {
    const queriesObj = { ...this.queryStrings }
    this.excludedFields.forEach((el) => delete queriesObj[el])

    const conditions = []
    const whereValues = []

    for (const field in queriesObj) {
      const condition = queriesObj[field] as Value | { [key: string]: Value }

      if (typeof condition === 'object') {
        for (const op in condition) {
          const value = condition[op]

          const operation = this.handleOperation(op, field, value)
          conditions.push(operation.condition)
          whereValues.push(operation.valueCluase)
        }
      } else {
        const match = field.match(/^([^\[]+)\[([^\]]+)\]$/)

        if (match) {
          const fieldName = match[1]
          const op = match[2]

          const operation = this.handleOperation(op, fieldName, condition)
          conditions.push(operation.condition)
          whereValues.push(operation.valueCluase)
        } else {
          conditions.push(`${field} = ?`)
          whereValues.push(condition)
        }
      }
    }

    this.whereClause = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : ''
    this.valuesMap.set('where', whereValues)

    return this
  }

  filter(filters?: Filter) {
    // ?name[ne]=jhon&release[gt]=2010&release[lt]=2020
    this.queryStrings = { ...filters }
    this.buildWhereClause()

    return this
  }

  sort(sort?: string) {
    // name:asc,release:desc
    // ?sort=name:asc,release:desc

    if (sort || this.queryStrings.sort) {
      const sortBy = sort || (this.queryStrings.sort as string)
      const sortParts = sortBy.split(',').map((part: string) => {
        const [field, order] = part.split(':')
        return `${field} ${order?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC'}`
      })

      this.sortClause = `ORDER BY ${sortParts.join(', ')}`
    } else {
      this.sortClause = `ORDER BY created_at DESC`
    }

    return this
  }

  paginate(pagination?: number) {
    const page = pagination || Number(this.queryStrings.page) || 1
    const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0

    this.offsetClause = `OFFSET ?`
    this.valuesMap.set('page', offset)

    return this
  }

  limit(limitation?: number) {
    const limit =
      limitation || this.queryStrings.limit
        ? Number(this.queryStrings.limit)
        : 20

    this.limitClause = `LIMIT ?`
    this.valuesMap.set('limit', limit)

    return this
  }

  findAll(filters = {} as Filter) {
    // filter { name = { in: ['jhon', 'jack', 'smith']}, { job: 'developer'}, title: { contains: 'one' }, sort: 'name:asc,release:desc', page: 1, limit: 20}
    // it's necessary to know:
    // if you use filter(), it's not necessary to use where() and vice versa. or() could comes after them both
    // as the previous advice, if you use filters paramter in findAll(filters) don't use filter() or where() but you could use or()

    this.queryStrings = { ...filters }
    if (Object.values(filters).length > 0) this.buildWhereClause()

    this.selectQuery = `
      SELECT ${this.selectClause} FROM ${this.table}
      ${this.whereClause} ${this.orClause}
      ${this.sortClause}
      ${this.limitClause} ${this.offsetClause}
    `
    const whereArr = this.valuesMap.get('where') || []
    const orArr = this.valuesMap.get('or') || []

    this.values = [
      ...whereArr,
      ...orArr,
      this.valuesMap.get('limit'),
      this.valuesMap.get('page')
    ]
    this.isOne = false
    return this
  }

  findById(id: number) {
    this.selectQuery = `
        SELECT ${this.selectClause} FROM ${this.table}
        WHERE id = ?
        LIMIT 1
      `
    this.values = [id]
    this.isOne = true
    return this
  }

  findOne(filters: Filter) {
    this.queryStrings = { ...filters }
    this.buildWhereClause()

    this.selectQuery = `
        SELECT ${this.selectClause} FROM ${this.table}
        ${this.whereClause} ${this.orClause}
        LIMIT 1
      `
    this.values = [...this.valuesMap.get('where'), this.valuesMap.get('or')]
    this.isOne = true
    return this
  }

  async create(body: InsertBody) {
    const keys = Object.keys(body)
    const values = Object.values(body)

    const sqlQuery = `
      INSERT INTO ${this.table} (${keys.join(', ')})
      VALUES (${keys.map(() => '?').join(', ')})
    `

    const [result] = await this.db.execute<ResultSetHeader>(sqlQuery, [
      ...values
    ])

    if (!result.insertId) return null

    this.findById(result.insertId)
    return this
  }

  private reset() {
    this.selectQuery = ''
    this.queryStrings = {}
    this.selectClause = '*'
    this.sortClause = 'Order BY created_at DESC'
    this.whereClause = ''
    this.orClause = ''
    this.limitClause = 'LIMIT 20'
    this.offsetClause = 'OFFSET 0'
    this.valuesMap.clear()
    this.isOne = false
  }

  async exec(): Promise<T | T[] | null> {
    console.log(this.selectQuery, this.valuesMap)
    try {
      const [rows] = await this.db.query<RowDataPacket[]>(
        this.selectQuery,
        this.values
      )

      if (rows && Array.isArray(rows))
        if (this.isOne) {
          this.reset()
          return rows[0] as T
        } else {
          return rows as T[]
        }
      else return null
    } catch (err) {
      throw new AppError(
        `Database query failed: ${(err as Error).message}`,
        500
      )
    } finally {
      this.reset()
    }
  }

  then<TResult1 = T | T[] | null, TResult2 = never>(
    onFulfilled:
      | ((value: T | T[] | null) => TResult1 | PromiseLike<TResult1>)
      | null,
    onRejected: (reason?: any) => TResult2 | PromiseLike<TResult2>
  ): Promise<TResult1 | TResult2> {
    return this.exec().then(onFulfilled, onRejected)
  }
}

export default Query
