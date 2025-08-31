import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import catchAsync from '../utils/catchAsync'
import { getOffsetByPageParam } from '../utils/helperFuns'

export const setUserFilter = catchAsync(async (req, res, next) => {
  const filters = req.query
  const excludedFields = [
    'id',
    'password',
    'bio',
    'refreshToken',
    'passwordResetToken',
    'passwordResetExpires',
    'passwordChangedAt',
    'sortBy',
    'sortOrder',
    'limit',
    'page'
  ]
  // because id[lt] for example isn't excluded, then I must to use another way

  excludedFields.forEach((field) => delete filters[field])
  res.locals.filterQueries = { ...filters }

  console.log(filters)

  next()
})

export const setFilter = catchAsync(async (req, res, next) => {
  const filters = req.query
  const excludedFields = ['search', 'sortBy', 'sortOrder', 'limit', 'page']
  excludedFields.forEach((field) => delete filters[field])
  res.locals.filterQueries = { ...filters }

  next()
})

export const setPaginationSortation = catchAsync(async (req, res, next) => {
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
