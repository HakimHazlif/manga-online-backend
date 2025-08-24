import { Response, NextFunction } from 'express'
import { Comictype } from '../entities/comictype.entity'
import { ComictypeService } from '../services/comictype.service'
import RequestHttp from '../types/request.types'
import { BaseController } from '../core/base.controller'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { toSnakeCase } from '../utils/helperFuns'

export class ComictypeController extends BaseController<
  Comictype,
  ComictypeService
> {
  constructor() {
    super(new ComictypeService(), 'manga')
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
