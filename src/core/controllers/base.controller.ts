import { AllService } from '../ports/allService'
import { BaseFilterParams } from '../../common/filter.params'
import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import AppError from '../../utils/error/AppError'
import catchAsync from '../../utils/catchAsync'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'
import { CreatedResponse } from '../../utils/response/CreateResponse'

export abstract class BaseController<
  TEntity,
  TService extends AllService<TEntity>,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> {
  constructor(protected readonly service: TService) {}

  findAll = catchAsync(async (req, res, next) => {
    const filters: TFilterParams = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation

    // I may use redis here to cache the data, but I must discuss with owner first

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

    const relations = req.relations || []

    const result = await this.service.findOneById(Number(id), ...relations)

    if (!result)
      return next(
        new AppError(`لم يتم العثور على العنصر المرتبط بـ ID: ${id}`, 404)
      )

    new OkResponse(res, result).send()
  })

  findOneBySlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const relations = req.relations || []

    const result = await this.service.findOneBySlug(slug, ...relations)

    if (!result)
      return next(
        new AppError(`لم يتم العثور على العنصر المرتبط بـ ID: ${slug}`, 404)
      )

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

  includeRelations = (...relations: string[]) =>
    catchAsync(async (req, res, next) => {
      req.relations = relations

      next()
    })
}
