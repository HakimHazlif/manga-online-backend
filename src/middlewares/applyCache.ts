import catchAsync from '../utils/catchAsync'

export const applyCache = catchAsync(async (req, res, next) => {
  req.cache = true
  next()
})
