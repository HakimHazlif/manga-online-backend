import { SearchQuery } from '../../common/searchQuery'
import catchAsync from '../../utils/catchAsync'
import { validateDto } from '../requests/validateDto.helper'

export const validateSearchQuery = catchAsync(async (req, res, next) => {
  const q = req.query.q

  res.locals.search = (await validateDto<SearchQuery>(SearchQuery, { q })).q

  next()
})
