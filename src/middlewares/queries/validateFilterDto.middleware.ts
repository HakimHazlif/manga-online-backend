import { ClassConstructor } from 'class-transformer'
import { FindParams } from '../../common/filter.params'
import catchAsync from '../../utils/catchAsync'
import { validateDto } from '../requests/validateDto.helper'

export const validateFilterDto = <T extends FindParams>(
  dtoClass: ClassConstructor<T>
) =>
  catchAsync(async (req, res, next) => {
    const filters = req.query

    const excludedFields = ['search', 'sortBy', 'sortOrder', 'limit', 'page']
    excludedFields.forEach((field) => delete filters[field])

    res.locals.filterQueries = await validateDto<T>(dtoClass, filters)

    next()
  })
