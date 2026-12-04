import { AllService } from '../ports/allService'
import { FilterParams } from '../../common/filter.params'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import AppError from '../../utils/error/AppError'
import catchAsync from '../../utils/catchAsync'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'
import { CreatedResponse } from '../../utils/response/CreateResponse'
import { IncludeConfig, WhereCondition } from '../ports/RepositoryOptions'

export abstract class BaseController<
  TEntity,
  TService extends AllService<TEntity>
> {
  constructor(protected readonly service: TService) {}

  findAll = catchAsync(async (req, res, next) => {
    const filters: WhereCondition<TEntity> = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<TEntity> = res.locals.sorting

    const call = req.cache ? 'readAll' : 'findAll'
    const [results, total] = await this.service[call](
      filters,
      pagination,
      sorting
    )

    // console.log('results:', {
    //   results,
    //   filters: JSON.stringify(filters),
    //   sorting: JSON.stringify(sorting)
    // })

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

    const include: IncludeConfig<TEntity> = res.locals.include ?? {}

    const call = req.cache ? 'readOneById' : 'findOneById'
    const result = await this.service[call](id, { include })

    if (!result)
      return next(
        new AppError(`لم يتم العثور على العنصر المرتبط بـ ID: ${id}`, 404)
      )

    new OkResponse(res, result).send()
  })

  findOneBySlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const include: IncludeConfig<TEntity> = res.locals.include ?? {}

    const call = req.cache ? 'readOneBySlug' : 'findOneBySlug'
    const result = await this.service[call](slug, { include })

    if (!result)
      return next(
        new AppError(`لم يتم العثور على العنصر المرتبط بـslug: ${slug}`, 404)
      )

    console.log('result:', result)

    new OkResponse(res, result).send()
  })

  create = catchAsync(async (req, res, next) => {
    const newItem = req.body

    const item = await this.service.createOne(newItem)

    new CreatedResponse(res, item).send()
  })

  // This method require always authController.authProtect middleware before
  createAsOwner = catchAsync(async (req, res, next) => {
    const userId = req.user?.id
    if (!userId) throw new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403)

    const newItem: Partial<TEntity> = { ...req.body, userId }
    const item = await this.service.createOne(newItem)

    new CreatedResponse(res, item).send()
  })

  update = catchAsync(async (req, res, next) => {
    const { id } = req.params
    const update = req.body
    const item = await this.service.update({ where: { id }, update })

    new OkResponse(res, item).send()
  })

  delete = catchAsync(async (req, res, next) => {
    const { id } = req.params

    await this.service.deleteById(id)

    res.sendStatus(204)
  })

  // middleware
  includeRelations = (include: IncludeConfig<TEntity>) =>
    catchAsync(async (req, res, next) => {
      res.locals.include = include

      next()
    })
}
