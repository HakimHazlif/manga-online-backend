import catchAsync from '../../utils/catchAsync'

export const setUserFilter = catchAsync(async (req, res, next) => {
  const filters = req.query
  const excludedFields = [
    'password',
    'bio',
    'refreshToken',
    'refresh_token',
    'passwordResetToken',
    'password_reset_token',
    'password_reset_expires',
    'password_changed_at',
    'sortBy',
    'sort_by',
    'sort_order',
    'limit',
    'page'
  ]

  excludedFields.forEach((field) => delete filters[field])
  res.locals.filterQueries = { ...filters }

  next()
})
