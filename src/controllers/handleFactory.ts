import pool from '../database'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'
import { TableName } from '../types/table.types'
import Query from '../utils/query'
import { Filter, Value } from '../types/filter.type'
import { Models } from '../types/models.types'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { DeepPartial, FindOptionsWhere } from 'typeorm'

interface IFindAllService<TEntity, TFilterParams> {
  findAll(
    filters: TFilterParams,
    pagination: PaginationParams,
    sortation: SortationParams,
    search?: string | null
  ): Promise<[TEntity[], number]>
  findOneById(id: number, joinedTable?: string): Promise<TEntity>
  findOneBy(
    where: FindOptionsWhere<TEntity>,
    joinedTable: string | null
  ): Promise<TEntity>
  createOne(createItemDto: DeepPartial<TEntity>): Promise<TEntity>
  // createMany(createItemDto: DeepPartial<TEntity[]>): Promise<TEntity[]>
  update(id: number, updateItemDto: DeepPartial<TEntity>): Promise<TEntity>
  deleteOne(id: number): Promise<void>
}

export abstract class BaseController<
  TEntity,
  TService extends IFindAllService<TEntity, TFilterParams>,
  TFilterParams extends object
> {
  protected service: TService
  private joinedTable: string

  constructor(service: TService, joinedTable: string = '') {
    this.service = service
    this.joinedTable = joinedTable // if you pass it joinedTable argument to class don't forget to add joinedTable string argument array of sanitizeBodyFields middleware before update and create endpoints
    // or you have to decide if useful if whether pass it or not. for example I don't use it to create a new chapter with its own pages
    // maybe I have to use DTO instead of this middleware. so I leaved this futural task here
  }

  findAll = catchAsync(async (req, res, next) => {
    const filters = (req.filterQueries as TFilterParams) ?? {}
    const pagination: PaginationParams = req.pagination ?? {
      offset: 0,
      limit: req.query.limit ? Number(req.query.limit) : 20
    }

    const sortation: SortationParams = req.sortation ?? {
      sortBy: 'createdAt',
      sortOrder: 'DESC'
    }

    const [results, total] = await this.service.findAll(
      filters,
      pagination,
      sortation,
      req.query.search as string
    )

    res.status(200).json({
      status: 'success',
      data: results,
      metadata: {
        page:
          pagination.offset === 0
            ? 1
            : pagination.offset / pagination.limit + 1,
        resultsNumber: results?.length || 0,
        pages: pagination.limit > 0 ? Math.ceil(total / pagination.limit) : 0,
        total
      }
    })
  })

  // findManyByForeignId = (foreignIdName: string) =>
  //   catchAsync(async (req, res, next) => {
  //     const params = { [foreignIdName]: req.params.id }
  //     const filters = { ...params, ...req.filterQueries } as TFilterParams
  //     const pagination: PaginationParams = req.pagination ?? {
  //       offset: 0,
  //       limit: req.query.limit ? Number(req.query.limit) : 20
  //     }

  //     const sortation: SortationParams = req.sortation ?? {
  //       sortBy: 'createdAt',
  //       sortOrder: 'DESC'
  //     }

  //     const [results, total] = await this.service.findAll(
  //       filters,
  //       pagination,
  //       sortation,
  //       req.query.search as string
  //     )

  //     res.status(200).json({
  //       status: 'success',
  //       data: results,
  //       metadata: {
  //         page:
  //           pagination.offset === 0
  //             ? 1
  //             : pagination.offset / pagination.limit + 1,
  //         resultsNumber: results?.length || 0,
  //         pages: pagination.limit > 0 ? Math.ceil(total / pagination.limit) : 0,
  //         total
  //       }
  //     })
  //   })

  findOneById = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const result = await this.service.findOneById(Number(id), this.joinedTable)

    if (!result)
      return next(new AppError(`The item with ID ${id} not found`, 404))

    res.status(200).json({
      status: 'success',
      data: result
    })
  })

  creat = catchAsync(async (req, res, next) => {
    const newItem = req.sanitizedBody as DeepPartial<TEntity>

    console.log(newItem)

    const item = await this.service.createOne(newItem)

    res.status(200).json({
      status: 'success',
      data: item
    })
  })

  update = catchAsync(async (req, res, next) => {
    const { id } = req.params
    const updatedItem = req.sanitizedBody as DeepPartial<TEntity>
    const item = await this.service.update(Number(id), updatedItem)

    res.status(200).json({
      status: 'success',
      data: item
    })
  })

  delete = catchAsync(async (req, res, next) => {
    const { id } = req.params

    await this.service.deleteOne(Number(id))

    res.sendStatus(204)
  })
}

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

    if (!row) return next(new AppError('Not found', 404))

    res.status(200).json({
      status: 'success',
      data: row
    })
  })

export const getOneToOne = ({
  Model,
  otherTable,
  joinOn,
  modelCols = '*',
  joinedCols = '',
  sortBy = ''
}: {
  Model: Query<Models>
  otherTable: string
  joinOn: string
  modelCols?: string
  joinedCols?: string
  sortBy?: string
}) =>
  catchAsync(async (req, res, next) => {
    const page = Number(req.query.page)
    const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0

    const { id, author_id, type, category_id } = req.params
    const filter: { [key: string]: string | number } = {
      id,
      ...req.query
    }
    if (type && author_id) {
      // that's only for get author's manga
      filter.type = type
      filter.author_id = author_id
      delete filter.id
    } else if (category_id) {
      filter.category_id = category_id
      delete filter.id
    }

    const data = (await Model.join({ on: joinOn, table: otherTable })
      .findAll()
      .select(modelCols, joinedCols)
      .filter(filter)
      .sort(
        sortBy ? (sortBy as string) : (req.query.sort as string | undefined)
      )
      .paginate(page)
      .limit(Number(req.query.limit))) as Models[]

    if (!data) return next(new AppError('Not found', 404))

    res.status(200).json({
      status: 'success',
      data,
      page: offset === 0 ? 1 : offset / 20 + 1,
      results: data?.length || 0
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

    res.status(201).json({
      status: 'success',
      data: {
        ...parentData,
        [tableLabel]: newRows
      },
      message: 'Data has added successfully'
    })
  })

export const updateOne = (Model: Query<Models>, tableLabel: string) =>
  catchAsync(async (req, res, next) => {
    const { id } = req.params
    const updatedData = req.sanitizedBody ?? {}

    const data = await Model.findByIdAndUpdate(id, updatedData)

    if (!data)
      return next(new AppError(`No ${tableLabel} found with this ID`, 404))

    res.status(200).json({
      status: 'success',
      data,
      message: `The ${tableLabel} has been updated successfully`
    })
  })

export const deleteOne = (
  Model: Query<Models>,
  table: string,
  targetColumn: string = 'id',
  isMiddleware: boolean = false
) =>
  catchAsync(async (req, res, next) => {
    const { id } = req.params

    const data = (await Model.findByIdAndDelete(
      id,
      targetColumn
    )) as ResultSetHeader

    if (data.affectedRows === 0)
      return next(new AppError(`${table} with id ${id} not found`, 404))

    if (isMiddleware) {
      res.locals.message = `${data.affectedRows} rows from ${table} table`
      return next()
    }

    const extraMessage = res.locals.message
      ? `, and ${res.locals.message} with ${targetColumn} in ${table} were also deleted`
      : ''

    res.status(200).json({
      status: 'success',
      message: `${table} with id ${id} was deleted successfully${extraMessage}.`
    })
  })
