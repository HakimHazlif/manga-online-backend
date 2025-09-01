import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { BaseFilterParams } from '../common/filter.params'
import { AllService } from '../common/allService.interface'
import {
  CreatedResponse,
  OkResponse,
  OkResponseWithMetadata
} from '../utils/successfulResponse.class'

export abstract class BaseController<
  TEntity,
  TService extends AllService<TEntity>,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> {
  constructor(
    protected readonly service: TService,
    private readonly joinedTable: string = ''
  ) {
    // if you pass joinedTable argument to class don't forget to add joinedTable string to argument array of sanitizeBodyFields middleware before update and create endpoints
    // or you have to decide it useful if whether pass it or not. for example I don't use it to create a new chapter with its own pages
    // maybe I have to use DTO instead of this middleware. so I leaved this to futural task here
  }

  findAll = catchAsync(async (req, res, next) => {
    const filters: TFilterParams = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation

    const [results, total] = await this.service.findAll(
      filters,
      pagination,
      sortation
    )

    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  findOneById = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const result = await this.service.findOneById(Number(id), this.joinedTable)

    if (!result)
      return next(new AppError(`The item with ID ${id} not found`, 404))

    new OkResponse(res, result).send()
  })

  creat = catchAsync(async (req, res, next) => {
    // const newItem = req.sanitizedBody as DeepPartial<TEntity>
    const newItem = req.body

    const item = await this.service.createOne(newItem)

    new CreatedResponse(res, item).send()
  })

  update = catchAsync(async (req, res, next) => {
    const { id } = req.params
    // const updatedItem = req.sanitizedBody as DeepPartial<TEntity>
    const updatedItem = req.body
    const item = await this.service.update(Number(id), updatedItem)

    new OkResponse(res, item).send()
  })

  delete = catchAsync(async (req, res, next) => {
    const { id } = req.params

    await this.service.deleteById(Number(id))

    res.sendStatus(204)
  })
}
