import catchAsync from '../../utils/catchAsync'
import { sqlOperators } from '../../utils/constants'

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
