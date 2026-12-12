import { ICategory } from './category.interface'
import { CategoryService } from './category.service'
import { BaseController } from '../../core/controllers/base.controller'
import catchAsync from '../../utils/catchAsync'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { WhereCondition } from '../../core/ports/RepositoryOptions'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'

export class CategoryController extends BaseController<
  ICategory,
  CategoryService
> {
  constructor(categoryService: CategoryService) {
    super(categoryService)
  }

  findAllForManagement = catchAsync(async (req, res, next) => {
    const filters: WhereCondition<ICategory> = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<ICategory> = res.locals.sorting

    const [categories, total] = await this.service.findAllWithMangaCount(
      filters,
      pagination,
      sorting
    )

    new OkResponseWithMetadata(
      res,
      categories,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })
}
