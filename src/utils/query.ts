import {
  Pool,
  PoolConnection,
  ResultSetHeader,
  RowDataPacket
} from 'mysql2/promise'
import { Filter, Operator, RequestBody, Value } from '../types/filter.type'
import { getOffsetByPageParam } from '../utils/helperFuns'
import AppError from './appError.class'

class Query<T> implements PromiseLike<T | T[] | null> {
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
  queryMethod = ''
  sqlQuery = ''
  queryStrings: Filter = {}
  id: number | string | null = null
  clausesMap = new Map([
    ['select', '*'],
    ['where', ''],
    ['or', ''],
    ['join', ''],
    ['sort', 'Order BY id DESC'],
    ['limit', 'LIMIT 20'],
    ['offset', 'OFFSET 0']
  ])
  valuesMap = new Map()
  values: (Value | Value[])[] = []
  joinedTabel = ''
  isOne = false
  isJoin = false
  howManyCreated = 0

  constructor(
    private table: string,
    private db: Pool | PoolConnection
  ) {}

  select(fields: string, joinedFields?: string) {
    // you can add first param like: 'chapter.id, chapter.name', it's not useful to add joinedFields param then.
    // if you like add joinedFields it's important to add join(), rather than it won't be consider
    // write your joinedFields as normal as you do with fields: 'id, slug', which specifies the fields of table that will be joined
    // you could simply add select('*', 'name, age') for sql syntax: 'SELECT table1.*, table2.name, table2.age' and vice versa. in case if you used select('*', '*'), it's not necessary because you able to just do select('*')
    // if you want to not consider in your selection syntax for one table you can pass empty string as for example first table argument which will be like: 'SELECT table2.* FROM '.
    // it's not make sense to pass two arguments as empty string
    if (this.isJoin) {
      let firstFields = `${this.table}.*`,
        secondFields = `${this.joinedTabel}.*`

      if (fields && fields === '*' && joinedFields && joinedFields === '*') {
        this.clausesMap.set('select', '*')
        return this
      }

      if (fields && fields !== '*') {
        firstFields = fields
          .split(',')
          .map((field) => {
            const newField = field.trim()
            return `${this.table}.${newField}`
          })
          .join(', ')
      } else if (fields === '') {
        firstFields = ''
      }

      if (joinedFields && joinedFields !== '*') {
        secondFields = joinedFields
          .split(',')
          .map((field) => {
            const newField = field.trim()
            return `${this.joinedTabel}.${newField} AS ${this.joinedTabel}_${newField}`
          })
          .join(', ')
      } else if (joinedFields === '') {
        secondFields = ''
      }

      this.clausesMap.set(
        'select',
        `${firstFields}${firstFields && secondFields && ', '} ${secondFields}`
      )
      return this
    }

    this.clausesMap.set('select', fields)
    return this
  }

  where(filters: Filter = {}, joinedFilters: Filter) {
    // if you want specify just joind table's field for where clause, you could assign first argument as empty object {}
    if (this.isJoin && Object.keys(filters).length > 0) {
      this.specifyTableToFilter(filters)
    } else if (joinedFilters && Object.keys(joinedFilters).length > 0) {
      this.specifyTableToFilter(joinedFilters)
    } else {
      this.queryStrings = { ...filters }
    }

    this.buildWhereClause()
    return this
  }

  or(filters: Filter[] = [], joinedFilter?: Filter[]) {
    // or([{ color: 'red' }, { status: { contains: 'emergency' }]).or([id: {in: [1,2,3,4]}])
    // this.orQueryStrings = { ...filters }
    // if you want specify just joind table's field for or clause, you could assign first argument as empty array []
    filters = filters.filter((el) => {
      const key = Object.keys(el)[0]
      !this.excludedFields.includes(key)
    })
    joinedFilter = joinedFilter
      ? joinedFilter.filter((el) => {
          const key = Object.keys(el)[0]
          !this.excludedFields.includes(key)
        })
      : []

    const newFilters: Filter[] | undefined =
      this.isJoin && filters
        ? filters.map((flt) => {
            const key = Object.keys(flt) as Value[]
            return { [`${this.table}.${key[0]}`]: flt }
          })
        : filters
    const newJoinedFilters: Filter[] | undefined =
      this.isJoin && joinedFilter
        ? joinedFilter.map((flt) => {
            const key = Object.keys(flt) as Value[]
            return { [`${this.joinedTabel}.${key[0]}`]: flt }
          })
        : filters

    const conditions: Value[] = []
    const orValues: (Value | Value[])[] = []

    let combinedFilters = newFilters && [...newFilters]
    combinedFilters = newJoinedFilters &&
      combinedFilters && [...combinedFilters, ...newJoinedFilters]

    combinedFilters &&
      combinedFilters.forEach((flt) => {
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

    if (this.clausesMap.get('where') && conditions.length) {
      this.clausesMap.set('or', ` OR (${conditions.join(' AND ')})`)
      this.valuesMap.set('or', orValues)
    }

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

    if (conditions.length) {
      this.clausesMap.set('where', `WHERE ${conditions.join(' AND ')}`)
      this.valuesMap.set('where', whereValues)
    }

    return this
  }

  filter(filters: Filter = {}, joinedFilter?: Filter) {
    // ?name[ne]=jhon&release[gt]=2010&release[lt]=2020
    // you can add filters and joinedFilter like: { id: 12, release: { gt: 2000 }}
    // if you like add joinedFilter it's important to add join() before, rather than it won't be consider
    // if you want specify just joind table's field for where clause, you could assign first argument as empty object {}
    this.excludedFields.forEach((el) => delete filters[el])
    joinedFilter && this.excludedFields.forEach((el) => delete joinedFilter[el])

    if (this.isJoin && Object.keys(filters).length > 0) {
      this.specifyTableToFilter(filters)
    } else if (joinedFilter && Object.keys(joinedFilter).length > 0) {
      this.specifyTableToFilter(joinedFilter)
    } else {
      this.queryStrings = { ...filters }
    }

    this.buildWhereClause()
    return this
  }

  sort(sort?: string) {
    // name:asc,release:desc
    // ?sort=name:asc,release:desc
    // for join table you could write: chapter.name:asc,page.releaseDate:desc
    // sort() by defaul is id, if you want other order you can specify it

    if (!!sort || !!this.queryStrings.sort) {
      const sortBy = sort || (this.queryStrings.sort as string)
      const sortParts = sortBy.split(',').map((part: string) => {
        const [field, order] = part.split(':')
        return `${field} ${order?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC'}`
      })

      this.clausesMap.set('sort', `ORDER BY ${sortParts.join(', ')}`)
    } else {
      this.clausesMap.set('sort', 'ORDER BY id DESC')
    }

    return this
  }

  paginate(pagination?: number) {
    const page = pagination || Number(this.queryStrings.page) || 1
    const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0

    this.clausesMap.set('offset', 'OFFSET ?')
    this.valuesMap.set('page', offset)

    return this
  }

  limit(limitation?: number) {
    const limit =
      limitation || this.queryStrings.limit
        ? Number(this.queryStrings.limit)
        : 20

    this.clausesMap.set('limit', 'LIMIT ?')
    this.valuesMap.set('limit', limit)

    return this
  }

  private specifyTableToFilter(filters: Filter) {
    const newFilters: Filter = {}
    Object.entries(filters).forEach(([key, value]) => {
      newFilters[`${this.table}.${key}`] = value
    })

    // const newJoinedFilter: Filter = {}
    // joinedFilter &&
    //   Object.entries(joinedFilter).forEach(([key, value]) => {
    //     newJoinedFilter[`${this.joinedTabel}.${key}`] = value
    //   })

    this.queryStrings = { ...newFilters }
  }

  findAll(filters: Filter = {}, joinedFilter?: Filter) {
    // filter { name = { in: ['jhon', 'jack', 'smith']}, { job: 'developer'}, title: { contains: 'one' }, sort: 'name:asc,release:desc', page: 1, limit: 20}
    // it's necessary to know:
    // if you use filter(), it's not necessary to use where() and vice versa. or() could comes after them both
    // as the previous advice, if you use filters paramter in findAll(filters) don't use filter() or where() but you could use or()
    // if you want specify just joind table's field for where clause, you could assign first argument as empty object {}
    this.excludedFields.forEach((el) => delete filters[el])
    joinedFilter && this.excludedFields.forEach((el) => delete joinedFilter[el])

    const filterLength = Object.values(filters).length
    if (this.isJoin && filterLength > 0) {
      this.specifyTableToFilter(filters)
    } else if (joinedFilter && Object.values(joinedFilter).length > 0) {
      this.specifyTableToFilter(joinedFilter)
    } else {
      this.queryStrings = { ...filters }
    }
    if (filterLength > 0) this.buildWhereClause()

    this.isOne = false
    this.queryMethod = 'findAll'
    return this
  }

  findById(id: number | string) {
    this.queryMethod = 'findById'
    const whereClause = this.isJoin
      ? `WHERE ${this.table}.id = ?`
      : 'WHERE id = ?'

    this.clausesMap.set('where', whereClause)
    this.values = [id]
    this.isOne = !this.isJoin
    return this
  }

  findOne(filters: Filter = {}, joinedFilter?: Filter) {
    // you could use select() and or(), but don't use filter(). other methods are meaningless and aren't have any effect
    this.excludedFields.forEach((el) => delete filters[el])
    joinedFilter && this.excludedFields.forEach((el) => delete joinedFilter[el])

    if (this.isJoin && Object.values(filters).length > 0) {
      this.specifyTableToFilter(filters)
    } else if (
      this.isJoin &&
      joinedFilter &&
      Object.values(joinedFilter).length > 0
    ) {
      this.specifyTableToFilter(joinedFilter)
    } else {
      this.queryStrings = { ...filters }
    }

    this.buildWhereClause()
    this.isOne = !this.isJoin
    this.queryMethod = 'findOne'
    return this
  }

  join({ on, table }: { on: string; table: string }) {
    // join() method have to be added first like join().findOne(filters).select() or join().findAll().select().sort().limit().page()
    // It's important to add .join() first
    // if you add select() you have to add sql syntax like this: 'chapter.id, chapter.name, page.slug, page.id AS page_id', or let default one '*'
    // on property have to be sql syntax as well like: 'chapter.id = page.chapter.id

    this.clausesMap.set('join', `JOIN ${table} ON ${on}`)
    this.isJoin = true
    this.joinedTabel = table
    return this
  }

  create(body: RequestBody) {
    const keys = Object.keys(body)
    this.values = Object.values(body)

    this.queryMethod = 'create'
    this.sqlQuery = `
      INSERT INTO ${this.table} (${keys.join(', ')})
      VALUES (${keys.map(() => '?').join(', ')})
    `

    this.isOne = true
    return this
  }

  createMany(body: RequestBody[]) {
    const keys = Object.keys(body[0])
    const placeholders: string[] = []
    this.values = []

    body.forEach((row) => {
      const rowValues = Object.values(row)
      placeholders.push(`(${keys.map(() => '?').join(', ')})`)
      this.values = [...this.values, ...rowValues]
    })

    this.sqlQuery = `
      INSERT INTO ${this.table} (${keys.join(', ')})
      VALUES ${placeholders.join(', ')}
    `

    this.howManyCreated = body.length
    this.queryMethod = 'create'
    this.isOne = false
    return this
  }

  async findByIdAndUpdate(id: number | string, body: RequestBody) {
    const data = await this.findById(id)

    if (!data) throw new AppError(`No ${this.table} found with this ID`, 404)

    const keys = Object.keys(body).map((key) => `${key} = ?`)
    this.values = Object.values(body)
    this.values.push(id)

    this.queryMethod = 'update'
    this.sqlQuery = `
      UPDATE ${this.table} 
      SET ${keys.join(', ')}
      WHERE id = ?
    `

    this.isOne = true
    return this
  }
  async findByIdAndDelete(id: number | string, targetColumn: string = 'id') {
    const data = await this.findById(id)

    if (!data) throw new AppError(`No ${this.table} found with this ID`, 404)

    this.values.push(id)

    this.queryMethod = 'delete'
    this.sqlQuery = `
      DELETE FROM ${this.table} 
      WHERE ${targetColumn || 'id'} = ?
    `
    return this
  }

  private reset() {
    this.sqlQuery = ''
    this.queryStrings = {}
    this.clausesMap.set('select', '*')
    this.clausesMap.set('sort', 'Order BY created_at DESC')
    this.clausesMap.set('where', '')
    this.clausesMap.set('or', '')
    this.clausesMap.set('limit', 'LIMIT 20')
    this.clausesMap.set('offset', 'OFFSET 0')
    this.clausesMap.set('join', '')
    this.valuesMap.clear()
    this.isOne = false
  }

  private setQueryString() {
    const whereArr = this.valuesMap.get('where') || []
    const orArr = this.valuesMap.get('or') || []
    switch (this.queryMethod) {
      case 'findAll':
        this.sqlQuery = `
            SELECT ${this.clausesMap.get('select')} FROM ${this.table}
            ${this.clausesMap.get('join')}
            ${this.clausesMap.get('where')} ${this.clausesMap.get('or')}
            ${this.clausesMap.get('sort')}
            ${this.clausesMap.get('limit')} ${this.clausesMap.get('offset')}
          `
        this.values = [
          ...whereArr,
          ...orArr,
          this.valuesMap.get('limit'),
          this.valuesMap.get('page')
        ]
        break
      case 'findById':
        this.sqlQuery = `
            SELECT ${this.clausesMap.get('select')} FROM ${this.table}
            ${this.clausesMap.get('join')}
            ${this.clausesMap.get('where')}
          `
        break
      case 'findOne':
        this.sqlQuery = `
            SELECT ${this.clausesMap.get('select')} FROM ${this.table}
            ${this.clausesMap.get('join')}
            ${this.clausesMap.get('where')} ${this.clausesMap.get('or')}
          `
        this.values = [...whereArr, ...orArr]
        break
    }
  }

  async exec(): Promise<T | T[] | ResultSetHeader | null> {
    this.setQueryString()

    console.log({
      selectQuery: this.sqlQuery,
      values: this.values,
      valuesMap: this.valuesMap,
      isOne: this.isOne
    })
    try {
      if (this.queryMethod === 'create') {
        const [insertRow] = await this.db.query<ResultSetHeader>(
          this.sqlQuery,
          this.values
        )

        if (!insertRow.insertId) return null

        if (this.isOne) return await this.findById(insertRow.insertId)
        else {
          const insertIds = Array.from(
            {
              length: insertRow.insertId + this.howManyCreated
            },
            (_, i) => insertRow.insertId + i
          )

          return await this.findAll({ id: { in: insertIds } })
        }
      } else if (this.queryMethod === 'update') {
        const [updatedRow] = await this.db.query<ResultSetHeader>(
          this.sqlQuery,
          this.values
        )

        if (updatedRow.affectedRows === 0) return null

        return await this.findById(this.values[this.values.length - 1] as Value)
      } else if (this.queryMethod === 'delete') {
        const [updatedRow] = await this.db.query<ResultSetHeader>(
          this.sqlQuery,
          this.values
        )

        return updatedRow
      } else {
        const [rows] = await this.db.query<RowDataPacket[]>(
          this.sqlQuery,
          this.values
        )

        if (rows && Array.isArray(rows))
          if (this.isOne) {
            return rows[0] as T
          } else {
            return rows as T[]
          }
        else return null
      }
    } catch (err) {
      throw new AppError(
        `Database query failed: ${(err as Error).message}`,
        500
      )
    } finally {
      this.reset()
    }
  }

  then<TResult1 = T | T[] | ResultSetHeader | null, TResult2 = never>(
    onFulfilled:
      | ((
          value: T | T[] | ResultSetHeader | null
        ) => TResult1 | PromiseLike<TResult1>)
      | null,
    onRejected: (reason?: any) => TResult2 | PromiseLike<TResult2>
  ): Promise<TResult1 | TResult2> {
    return this.exec().then(onFulfilled, onRejected)
  }
}

export default Query
