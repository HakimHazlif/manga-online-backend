import catchAsync from '../../utils/catchAsync'
import { validateDto } from '../requests/validateDto.helper'

export const validateFilterDto = (dtoClass: any) =>
  catchAsync(async (req, res, next) => {
    const filters = req.query

    const excludedFields = ['search', 'sortBy', 'sortOrder', 'limit', 'page']
    excludedFields.forEach((field) => delete filters[field])

    res.locals.filterQueries = await validateDto(dtoClass, filters)

    next()
  })
