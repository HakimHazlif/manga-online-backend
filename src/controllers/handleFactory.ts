import pool from '../database'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'

export const getAll = (
  table: string,
  whereClause: string = '',
  setByParent: boolean = false
) =>
  catchAsync(async (req, res, next) => {
    const { id } = req.params
    const page = Number(req.query.page)
    const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0
    const sort = req.query.sort || 'id'
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC'

    const filters = []
    const values = []

    if (id && setByParent) values.push(id) // we don't push into filter here because we have already whereClause in this case
    if (req.query.author && table === 'manga') {
      filters.push('author = ?')
      const authorQuery = req.query.author
      let author = ''

      if (typeof authorQuery === 'string') {
        author = authorQuery
          .split('_')
          .map(
            (name: string) => name.charAt(0).toUpperCase() + name.substring(1)
          )
          .join(' ')
      }

      values.push(author)
    }
    if (req.query.releaseYear && table === 'manga') {
      filters.push('releaseDate = ?')
      values.push(req.query.releaseYear)
    }

    const whereClauses = !whereClause
      ? filters.length > 0
        ? `WHERE ${filters.join('AND ')}`
        : ''
      : filters.length > 0
        ? whereClause + ` AND ${filters.join('AND ')}`
        : whereClause

    const [rows] = await pool.query<RowDataPacket[]>(
      `
          SELECT * FROM ${table}
          ${whereClauses}
          ORDER BY ${sort} ${order}
          LIMIT 20 OFFSET ?;
        `,
      [...values, offset]
    )

    if (!rows || (Array.isArray(rows) && rows.length === 0))
      return next(new AppError(`No ${table}s data found`, 404))

    res.status(200).json({
      status: 'success',
      data: rows,
      page: offset === 0 ? 1 : offset / 20 + 1,
      results: rows?.length || 0
    })
  })

export const getOne = (
  table: string,
  whereClause: string,
  childTable: string = '',
  childWhereClause: string = ''
) =>
  catchAsync(async (req, res, next) => {
    const { id, slug } = req.params

    const value = table === 'manga' ? slug : id

    if (!value)
      return next(
        new AppError(
          `Missing required parameter: ${table === 'manga' ? 'slug' : 'id'}`,
          400
        )
      )

    const [targetRow] = await pool.query<RowDataPacket[]>(
      `
        SELECT * FROM ${table}
        ${whereClause}
        LIMIT 1;
      `,
      [value]
    )

    if (!targetRow || (Array.isArray(targetRow) && targetRow.length === 0))
      return next(new AppError(`No ${table} data found`, 404))

    const childValue = table === 'manga' ? targetRow[0].id : id
    let data
    if (childTable) {
      const [childrenRows] = await pool.query<RowDataPacket[]>(
        `
          SELECT * FROM ${childTable} 
          ${childWhereClause};
        `,
        [childValue]
      )

      if (
        !childrenRows ||
        (Array.isArray(childrenRows) && childrenRows.length === 0)
      )
        return next(new AppError(`No ${childTable}s data found`, 404))

      data = {
        ...targetRow[0],
        [`${childTable}s`]: childrenRows
      }
    }

    res.status(200).json({
      status: 'success',
      data: data ? data : targetRow[0]
    })
  })

export const addOne = (
  table: string,
  childTable: string = '',
  childKey: string = '',
  childColumn: string = ''
) =>
  catchAsync(async (req, res, next) => {
    const { [childKey]: extracted, ...parentKeys } = req.body

    const keys = Object.keys(parentKeys).join(', ')
    const values = Object.values(parentKeys)
    const placeholders = values.map(() => '?').join(', ')

    const [result] = await pool.query<ResultSetHeader>(
      `
        INSERT INTO ${table} (${keys})
        VALUES (${placeholders})
      `,
      values
    )

    if (!result.insertId)
      return next(new AppError(`No ${table} data found`, 400))

    const failedChildrenRows: string[] = []
    const addedChildrenIds: number[] = []

    if (childKey && childTable) {
      for (const row of extracted) {
        const childKeys = Object.keys(row)
        childKeys.push(childColumn)
        const childValues = Object.values(row)
        childValues.push(result.insertId)
        const childPlaceholders = childValues.map(() => '?').join(', ')

        const [childResult] = await pool.query<ResultSetHeader>(
          `
            INSERT INTO ${childTable} (${childKeys.join(', ')})
            VALUES (${childPlaceholders})
          `,
          childValues
        )

        if (!childResult.insertId)
          failedChildrenRows.push(row?.image ?? String(row.slug))
        else addedChildrenIds.push(childResult.insertId)
      }
    }

    if (failedChildrenRows.length > 0)
      return next(
        new AppError(
          `Some ${childKey} were not added: ${failedChildrenRows.join(', ')}`,
          400
        )
      )

    res.status(201).json({
      status: 'success',
      newId: result.insertId,
      childrenIds: childKey ? addedChildrenIds : null,
      message: 'Data has added successfully'
    })
  })

export const deleteOne = (
  table: string,
  whereClause: string,
  isMiddleware: boolean = false,
  relatedTables: string[] = [],
  relatedColumn: string = ''
) =>
  catchAsync(async (req, res, next) => {
    const { id } = req.params

    if (!id) return next(new AppError('Missing required parameter: id', 400))

    const [result] = await pool.query<ResultSetHeader>(
      `
        DELETE FROM ${table}
        ${whereClause};
      `,
      [id]
    )

    if (isMiddleware) {
      res.locals.message = `${result.affectedRows} rows from ${table} table`
      return next()
    }

    if (result.affectedRows === 0)
      return next(new AppError(`data with id ${id} not found`, 404))

    const deletePromises = relatedTables.map((table) =>
      pool.query(
        `
          DELETE FROM ${table}
          WHERE ${relatedColumn} = ?
        `,
        [id]
      )
    )
    await Promise.all(deletePromises)

    const extraMessage = res.locals.message
      ? `, and ${res.locals.message} belonging to the ${table} were also deleted`
      : ''

    res.status(200).json({
      status: 'success',
      message: `${table} with id ${id} was deleted successfully${extraMessage}.`
    })
  })
