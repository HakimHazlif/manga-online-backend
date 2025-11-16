import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import catchAsync from '../utils/catchAsync'
import { sqlOperators } from '../utils/constants'
import { getOffsetByPageParam } from '../utils/helperFuns'

export const setUserFilter = catchAsync(async (req, res, next) => {
  const filters = req.query
  const excludedFields = [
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
  // for skipp password[eq], password[lt], password[gt], password[in], and password[contains] etc.
  // time complexity O(8 + 6 * 8)= 56n. It won't grow because excludedFields and sqlOperators having stable elements
  // everytime you would add a sensetive field to excludedFields array, pop it at first or it won't be included by slice method.
  excludedFields.slice(0, -4).forEach((field) => {
    Object.keys(sqlOperators).forEach((key) => {
      excludedFields.push(`${field}[${key}]`)
    })
  })

  excludedFields.forEach((field) => delete filters[field])
  res.locals.filterQueries = { ...filters }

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

export const getGuestIpAddress = catchAsync(async (req, res, next) => {
  const forwardedFor = req.headers['x-forwarded-for']
  const ipAddress =
    req.ip ||
    (typeof forwardedFor === 'string'
      ? forwardedFor.split(',')[0]
      : forwardedFor?.[0]) ||
    req.socket.remoteAddress

  req.ipAddress = ipAddress
  next()
})
