import pool from '../database'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'
import { TableName } from '../types/table.types'
import Query from '../utils/query'
import { UserType } from '../models/user.model'
import { Filter } from '../types/filter.type'
import { MangaType } from '../models/manga.model'
import { Models } from '../types/models.types'

export const getAll = ({
  Model,
  tableLabel,
  sanitizedColumns = '*'
}: {
  Model: Query<Models>
  tableLabel: string
  sanitizedColumns?: string
}) =>
  catchAsync(async (req, res, next) => {
    const page = Number(req.query.page)
    const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0

    // const sort = req.query.sort || 'id'
    // const order = req.query.order === 'asc' ? 'ASC' : 'DESC'

    // const whereClauses = req.filtersClause ?? ''
    // const values = req.filtingVlaues ?? []

    // const [rows] = await pool.query<RowDataPacket[]>(
    //   `
    //       SELECT ${sanitizedColumns} FROM ${table}
    //       ${whereClauses}
    //       ORDER BY ${sort} ${order}
    //       LIMIT 20 OFFSET ?;
    //     `,
    //   [...values, offset]
    // )
    const data = (await Model.select(sanitizedColumns)
      .filter(req.query as Filter)
      .sort(req.query.sort as string)
      .limit(Number(req.query.limit))
      .paginate(page)
      .findAll()) as Models[]

    if (!data) return next(new AppError(`No ${tableLabel} data found`, 404))

    res.status(200).json({
      status: 'success',
      data: {
        [tableLabel]: data
      },
      page: offset === 0 ? 1 : offset / 20 + 1,
      results: data?.length || 0
    })
  })

export const populateRelatedIds = ({
  relationTable,
  whereClause,
  requiredTable,
  mainProperty,
  errorMessage
}: {
  relationTable: TableName
  whereClause: string
  requiredTable: TableName
  mainProperty: string
  errorMessage: string
}) =>
  catchAsync(async (req, res, next) => {
    const page = Number(req.query.page)
    const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC'

    const { id, type } = req.params // type for author table whether are they author or artist
    const values: (string | number)[] = [id]
    if (type) values.push(type)
    // values.push(offset)

    const [rows] = await pool.query<RowDataPacket[]>(
      `
        SELECT * FROM ${relationTable}
        ${whereClause}
        ORDER BY ${mainProperty} ${order}
        LIMIT 20 OFFSET ?;
      `,
      [...values, offset]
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

export const getOne = ({
  table,
  whereClause,
  errorMessage,
  bySlug = false,
  childTable = '',
  childWhereClause = '',
  childErrorMessage = '',
  sanitizedColumns = '*'
}: {
  table: TableName
  whereClause: string
  errorMessage: string
  bySlug?: boolean
  childTable?: TableName | ''
  childWhereClause?: string
  childErrorMessage?: string
  sanitizedColumns?: string
}) =>
  catchAsync(async (req, res, next) => {
    const { id, slug } = req.params

    const value = bySlug ? slug : id

    const [targetRow] = await pool.query<RowDataPacket[]>(
      `
        SELECT ${sanitizedColumns} FROM ${table}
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
      data: {
        [table]: data ? data : targetRow[0]
      }
    })
  })

export const addOne = (
  table: TableName,
  tableLabel: string,
  isMiddleware: boolean = false
) =>
  catchAsync(async (req, res, next) => {
    const keys = req.fieldsQuery
    const values = req.valuesQuery
    const placeholders = values?.map(() => '?').join(', ')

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
      res.locals.insertId = result.insertId // after the data has beed added then we pass its inseted id into other handler to make related table
      return next()
    }

    res.status(201).json({
      status: 'success',
      new_id: result.insertId,
      message: `${tableLabel} has added successfully`
    })
  })

export const addAll = (
  table: TableName,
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
      // Explanation: skip 'id', 'created_at', and 'updated_at' when inserting data
      const fields = Object.fromEntries(
        Object.entries(row).filter(
          ([key]) => !['id', 'created_at', 'updated_at'].includes(key)
        )
      )

      const keys = Object.keys(fields)
      if (areChildren && insertId) keys.push(parentColumn)

      const values = Object.values(fields)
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

export const updateOne = (table: TableName, tableLabel: string) =>
  catchAsync(async (req, res, next) => {
    const { id } = req.params

    const keys = req.fieldsQuery
    const values = req?.valuesQuery ?? []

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
  table: TableName,
  tableLabel: string,
  whereClause: string = 'WHERE id = ?',
  isMiddleware: boolean = false
) =>
  catchAsync(async (req, res, next) => {
    const { id } = req.params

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
