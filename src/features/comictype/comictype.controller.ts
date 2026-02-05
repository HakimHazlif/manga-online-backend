import { ComictypeService } from './comictype.service'
import catchAsync from '../../utils/catchAsync'
import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { toSnakeCase } from '../../utils/helperFuns'
import { IComictype } from './comictype.interface'
import { BaseController } from '../../core/controllers/base.controller'

export class ComictypeController extends BaseController<
  IComictype,
  ComictypeService
> {
  constructor(comictypeService: ComictypeService) {
    super(comictypeService)
  }

  findComictypeAndManga = catchAsync(async (req, res, next) => {
    const { id } = req.params
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation
    sortation.sortBy = toSnakeCase(sortation.sortBy)

    const [comictype, total] = await this.service.findComictypeAndManga(
      Number(id),
      pagination,
      sortation
    )

    res.status(200).json({
      status: 'success',
      data: comictype,
      metadata: {
        page:
          pagination.offset === 0
            ? 1
            : pagination.offset / pagination.limit + 1,
        resultsNumber: comictype.manga?.length || 0,
        pages: pagination.limit > 0 ? Math.ceil(total / pagination.limit) : 0,
        total
      }
    })
  })
}
