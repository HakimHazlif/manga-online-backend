import { SearchQuery } from '../../common/searchQuery'
import catchAsync from '../../utils/catchAsync'
import { validateDto } from '../requests/validateDto.helper'

export const validateSearchQuery = catchAsync(async (req, res, next) => {
  const search = req.query.q

  await validateDto<SearchQuery>(SearchQuery, { search })

  next()
})
