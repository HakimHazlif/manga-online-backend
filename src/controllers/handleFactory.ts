import pool from '../database'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'
import { TableName } from '../types/table.types'
import Query from '../utils/query'
import { UserType } from '../models/user.model'
import { Filter, Value } from '../types/filter.type'
import { MangaType } from '../models/manga.model'
import { Models } from '../types/models.types'
import { table } from 'console'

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

    const data = (await Model.findAll()
      .select(sanitizedColumns)
      .filter(req.query as Filter)
      .sort(req.query.sort as string)
      .paginate(page)
      .limit(Number(req.query.limit))) as Models[]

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
  Model,
  byId = true,
  sanitizedColumns = '*'
}: {
  Model: Query<Models>
  byId?: boolean
  sanitizedColumns?: string
}) =>
  catchAsync(async (req, res, next) => {
    const { id, slug } = req.params

    const value: { [key: string]: Value } = byId
      ? { id: Number(id) }
      : { slug: slug }

    const row = (await Model.findOne(value).select(sanitizedColumns)) as Models

    // const [targetRow] = await pool.query<RowDataPacket[]>(
    //   `
    //     SELECT ${sanitizedColumns} FROM ${table}
    //     ${whereClause}
    //     LIMIT 1;
    //   `,
    //   [value]
    // )

    if (!row) return next(new AppError('Not found', 404))

    // const childValue = byId ? id : row.id
    // let data
    // if (childTable) {
    //   const [childrenRows] = await pool.query<RowDataPacket[]>(
    //     `
    //       SELECT * FROM ${childTable}
    //       ${childWhereClause};
    //     `,
    //     [childValue]
    //   )

    //   if (
    //     !childrenRows ||
    //     (Array.isArray(childrenRows) && childrenRows.length === 0)
    //   )
    //     return next(new AppError(childErrorMessage, 404))

    //   data = {
    //     ...targetRow[0],
    //     [`${childTable}s`]: childrenRows
    //   }
    // }

    res.status(200).json({
      status: 'success',
      data: row
    })
  })

export const getOneToMany = ({
  Model,
  otherTable,
  joinOn,
  byId = true,
  modelCols = '*',
  joinedCols = ''
}: {
  Model: Query<Models>
  otherTable: string
  joinOn: string
  byId?: boolean
  modelCols?: string
  joinedCols?: string
}) =>
  catchAsync(async (req, res, next) => {
    const { id, slug } = req.params

    const value: { [key: string]: Value } = byId
      ? { id: Number(id) }
      : { slug: slug }

    const rows = (await Model.join({
      table: otherTable,
      on: joinOn
    })
      .findOne(value)
      .select(modelCols, joinedCols)) as Models[]

    if (!rows) return next(new AppError('Not found', 404))

    const embeddedData: Record<
      string,
      string | number | { [keyChild: string]: string | number }[]
    > = {
      [`${otherTable}s`]: []
    }
    const arr: { [keyChild: string]: string | number }[] = []

    rows.forEach((row) => {
      const child: { [keyChild: string]: string | number } = {}

      Object.entries(row).forEach(([key, value]) => {
        if (key.startsWith(`${otherTable}_`)) {
          child[`${key.slice(otherTable.length + 1)}`] = value
        } else {
          embeddedData[key] = value
        }
      })

      arr.push(child)
    })

    embeddedData[`${otherTable}s`] = arr

    res.status(200).json({
      status: 'success',
      data: embeddedData
    })
  })

export const addOne = (
  Model: Query<Models>,
  tableLabel: string,
  isMiddleware: boolean = false
) =>
  catchAsync(async (req, res, next) => {
    const data = req.sanitizedBody ?? {}

    const row = (await Model.create(data)) as Models

    if (!row && !row[0])
      return next(new AppError(`No ${tableLabel} found`, 400))

    if (isMiddleware) {
      res.locals.insertId = row.id // after the data has beed added then we pass its inseted id into other handler to make related table
      console.log(row)
      return next()
    }

    res.status(201).json({
      status: 'success',
      data: row,
      message: `${tableLabel} has added successfully`
    })
  })

export const addManyToOne = (
  Model: Query<Models>,
  ParentModel: Query<Models>,
  tableLabel: string,
  parentColumn: string = ''
) =>
  catchAsync(async (req, res, next) => {
    const { [tableLabel]: rows } = req.body
    const { insertId } = res.locals

    const addRelatedRow = rows.map((row: Filter) => ({
      ...row,
      [parentColumn]: insertId
    }))

    const newRows = (await Model.createMany(addRelatedRow)) as Models
    const parentData = await ParentModel.findById(insertId)

    // for (const row of rows) {
    //   // Explanation: skip 'id', 'created_at', and 'updated_at' when inserting data
    //   const fields = Object.fromEntries(
    //     Object.entries(row).filter(
    //       ([key]) => !['id', 'created_at', 'updated_at'].includes(key)
    //     )
    //   )

    //   const keys = Object.keys(fields)
    //   if (areChildren && insertId) keys.push(parentColumn)

    //   const values = Object.values(fields)
    //   if (areChildren && insertId) values.push(insertId)

    //   // const placeholders = values.map(() => '?').join(', ')

    //   // const [result] = await pool.query<ResultSetHeader>(
    //   //   `
    //   //     INSERT INTO ${table} (${keys.join(', ')})
    //   //     VALUES (${placeholders})
    //   //   `,
    //   //   values
    //   // )

    //   // if (!result.insertId) failedRows.push(row?.[mainColumm])
    //   // else addedIds.push(result.insertId)
    // }

    // if (failedRows.length > 0)
    //   return next(
    //     new AppError(
    //       `Some ${tableLabel} were not added: ${failedRows.join(', ')}`,
    //       400
    //     )
    //   )

    // const insetedIdsName = areChildren ? 'childrenIDs' : 'newIDs'

    res.status(201).json({
      status: 'success',
      data: {
        ...parentData,
        [tableLabel]: newRows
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
