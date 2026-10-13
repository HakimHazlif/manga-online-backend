import HttpRequest from '../../common/interfaces/HttpRequest'
import {
  ClientPaginationParams,
  PaginationParams
} from '../../common/pagination.params'
import { SortByParams, SortingParams } from '../../common/sorting.params'
import catchAsync from '../../utils/catchAsync'
import { getOffsetByPageParam } from '../../utils/helperFuns'
import { validateDto } from '../requests/validateDto.helper'

export const applyPagination = catchAsync(async (req, res, next) => {
  let pageParam = !isNaN(Number(req.query.page)) ? Number(req.query.page) : 1
  let limitParam = !isNaN(Number(req.query?.limit))
    ? Number(req.query?.limit)
    : 20

  const { page, limit } = await validateDto<{
    page: number
    limit: number
  }>(ClientPaginationParams, { page: pageParam, limit: limitParam })

  const offset = getOffsetByPageParam(page, limit) ?? 0
  const pagination: PaginationParams = {
    offset,
    limit
  }

  res.locals.pagination = pagination
  next()
})

export const applySortingParams = <T extends SortByParams>(
  DtoClass: new () => T
) =>
  catchAsync(async (req, res, next) => {
    const allowed = Object.keys(new DtoClass()) as Extract<keyof T, string>[]
    let requested: string = extractSortBy(req)

    const sortBy = allowed.find((key) => key === requested) ?? 'createdAt'

    const sortOrder = req.query.sortOrder
    const sorting: SortingParams<T> = {
      sortBy,
      sortOrder:
        sortOrder === 'ASC' || sortOrder === 'DESC' ? sortOrder : 'DESC'
    }

    res.locals.sorting = sorting
    next()
  })

export const extractSortBy = (req: HttpRequest): string => {
  const querySortBy = req.query.sortBy

  if (typeof querySortBy === 'string') {
    return querySortBy
  } else if (Array.isArray(querySortBy)) {
    return querySortBy[0]?.toString()
  } else if (querySortBy && typeof querySortBy === 'object') {
    const value = querySortBy.sortBy
    const sort = Array.isArray(value) ? value[0]?.toString() : value?.toString()

    return !sort ? 'createdAt' : sort
  } else {
    return 'createdAt'
  }
}
