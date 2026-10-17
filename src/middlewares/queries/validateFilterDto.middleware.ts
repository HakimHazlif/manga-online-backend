import { ClassConstructor } from 'class-transformer'
import { FindParams } from '../../common/filter.params'
import catchAsync from '../../utils/catchAsync'
import { validateDto } from '../requests/validateDto.helper'
import { WhereCondition } from '../../core/ports/RepositoryOptions'
import { buildWhere } from '../../utils/buildWhere'

export const validateFilterDto = <T extends FindParams, E>(
  dtoClass: ClassConstructor<T>,
  transform?: (params: T, where: WhereCondition<E>) => WhereCondition<E>
) =>
  catchAsync(async (req, res, next) => {
    const filters = req.query

    const excludedFields = ['search', 'sortBy', 'sortOrder', 'limit', 'page']
    excludedFields.forEach((field) => delete filters[field])

    const fq = await validateDto<T>(dtoClass, filters)

    res.locals.filterQueries = buildWhere(fq, transform)

    next()
  })
