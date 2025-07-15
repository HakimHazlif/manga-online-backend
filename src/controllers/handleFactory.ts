import pool from '../database'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'

export const getAll = (
  table: string,
  whereClause: string = '',
  isParentId: boolean = false
) =>
  catchAsync(async (req, res, next) => {
    const { id } = req.params
    const page = Number(req.query.page)
    const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0
    const sort = req.query.sort || 'id'
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC'

    const filters = []
    const values = []

    if (id && isParentId) values.push(id) // we don't push into filter here because we have already whereClause in this case // that's for get chapters that related to manga id, maybe this will usefull for other related tables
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

export const populateRelatedIds = (
  relationTable: string,
  whereClause: string,
  requiredTable: string,
  mainProperty: string,
  errorMessage: string
) =>
  catchAsync(async (req, res, next) => {
    const { id, type } = req.params
    const page = Number(req.query.page)
    const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC'

    const values: (string | number)[] = [id]
    if (type) values.push(type)
    values.push(offset)

    const [rows] = await pool.query<RowDataPacket[]>(
      `
      SELECT * FROM ${relationTable}
      ${whereClause}
      ORDER BY ${mainProperty} ${order}
      LIMIT 20 OFFSET ?;
    `,
      values
    )

    if (!rows || (Array.isArray(rows) && rows.length === 0))
      return next(new AppError(errorMessage, 404))

    const ids = rows.map((row) => row[mainProperty])
    const placeholders = ids.map(() => '?').join(', ')

    const [results] = await pool.query<RowDataPacket[]>(
      `
        SELECT * FROM ${requiredTable}
        WHERE id IN (${placeholders})
      `,
      ids
    )

    if (!results || (Array.isArray(results) && results.length === 0))
      return next(new AppError(errorMessage, 404))

    res.status(200).json({
      status: 'success',
      data: results,
      page: offset === 0 ? 1 : offset / 20 + 1,
      results: results?.length || 0
    })
  })

export const getOne = (
  table: string,
  whereClause: string,
  errorMessage: string,
  bySlug: boolean = false,
  childTable: string = '',
  childWhereClause: string = '',
  childErrorMessage: string = ''
) =>
  catchAsync(async (req, res, next) => {
    const { id, slug } = req.params

    const value = bySlug ? slug : id

    if (!value)
      return next(
        new AppError(
          `Missing required parameter: ${bySlug ? 'slug' : 'id'}`,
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
      return next(new AppError(errorMessage, 404))

    const childValue = bySlug ? targetRow[0].id : id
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
        return next(new AppError(childErrorMessage, 404))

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
  tableLabel: string,
  isMiddleware: boolean = false,
  expectedProperty: string = ''
) =>
  catchAsync(async (req, res, next) => {
    const { [expectedProperty]: children, ...parentKeys } = req.body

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
      return next(new AppError(`No ${tableLabel} found`, 400))

    if (isMiddleware) {
      res.locals.insertId = result.insertId
      return next()
    }

    res.status(201).json({
      status: 'success',
      newId: result.insertId,
      message: `${tableLabel} has added successfully`
    })
  })

export const addAll = (
  table: string,
  tableLabel: string,
  mainColumm: string,
  areChildren: boolean = false,
  parentColumn: string = ''
) =>
  catchAsync(async (req, res, next) => {
    const { [tableLabel]: rows } = req.body
    const { insertId } = res.locals

    const failedRows: string[] = []
    const addedIds: number[] = []

    for (const row of rows) {
      const keys = Object.keys(row)
      if (areChildren && insertId) keys.push(parentColumn)

      const values = Object.values(row)
      if (areChildren && insertId) values.push(insertId)

      const placeholders = values.map(() => '?').join(', ')

      const [result] = await pool.query<ResultSetHeader>(
        `
          INSERT INTO ${table} (${keys.join(', ')})
          VALUES (${placeholders})
        `,
        values
      )

      if (!result.insertId) failedRows.push(row?.[mainColumm])
      else addedIds.push(result.insertId)
    }

    if (failedRows.length > 0)
      return next(
        new AppError(
          `Some ${tableLabel} were not added: ${failedRows.join(', ')}`,
          400
        )
      )

    const insetedIdsName = areChildren ? 'childrenIDs' : 'newIDs'

    res.status(201).json({
      status: 'success',
      data: {
        newID: areChildren ? insertId : null,
        [insetedIdsName]: addedIds
      },
      message: 'Data has added successfully'
    })
  })

export const updateOne = (
  table: string,
  tableLabel: string,
  unwantedUpdates: string[] = ['id', 'created_at', 'updated_at']
) =>
  catchAsync(async (req, res, next) => {
    const { id } = req.params

    if (!id) return next(new AppError('Missing required parameter: id', 400))

    const fields = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => !unwantedUpdates.includes(key))
    )
    const keys = Object.keys(fields)
      .map((key) => `${key} = ?`)
      .join(', ')
    const values = Object.values(fields)

    const [result] = await pool.query<ResultSetHeader>(
      `
        UPDATE ${table} 
        SET ${keys}
        WHERE id = ?;
      `,
      [...values, id]
    )
    if (result.affectedRows === 0)
      return next(new AppError(`No ${tableLabel} found with this ID`, 404))

    res.status(200).json({
      status: 'success',
      message: `The ${tableLabel} has been updated successfully`
    })
  })

export const deleteOne = (
  table: string,
  tableLabel: string,
  whereClause: string,
  isMiddleware: boolean = false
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
      return next(new AppError(`${tableLabel} with id ${id} not found`, 404))

    const extraMessage = res.locals.message
      ? `, and ${res.locals.message} belonging to the ${tableLabel} were also deleted`
      : ''

    res.status(200).json({
      status: 'success',
      message: `${tableLabel} with id ${id} was deleted successfully${extraMessage}.`
    })
  })
