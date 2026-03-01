import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import catchAsync from '../../utils/catchAsync'
import { getOffsetByPageParam } from '../../utils/helperFuns'

export const applyPaginationAndSorting = catchAsync(async (req, res, next) => {
  const page = !isNaN(Number(req.query.page)) ? Number(req.query.page) : 1
  const limit = !isNaN(Number(req.query?.limit)) ? Number(req.query?.limit) : 20
  const offset = getOffsetByPageParam(page, limit) ?? 0
  const pagination: PaginationParams = {
    offset,
    limit: req.query.limit ? Number(req.query.limit) : 20
  }
  const sortation: SortationParams = {
    sortBy: req.query?.sortBy ? String(req.query.sortBy) : 'createdAt',
    sortOrder:
      req.query.sortOrder === 'ASC' || req.query.sortOrder === 'DESC'
        ? req.query.sortOrder
        : 'DESC'
  }

  res.locals.pagination = pagination
  res.locals.sortation = sortation

  next()
})
