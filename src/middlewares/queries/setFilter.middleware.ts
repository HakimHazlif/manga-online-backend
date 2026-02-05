import catchAsync from '../../utils/catchAsync'

export const setFilter = catchAsync(async (req, res, next) => {
  const filters = req.query
  const excludedFields = ['search', 'sortBy', 'sortOrder', 'limit', 'page']
  excludedFields.forEach((field) => delete filters[field])
  res.locals.filterQueries = { ...filters }

  next()
})
