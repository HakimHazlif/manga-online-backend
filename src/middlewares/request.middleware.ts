import { RequestBody } from '../types/filter.type'
import AppError from '../utils/appError.class'
import catchAsync from '../utils/catchAsync'

export const validRequiredParams = (requiredParams: string[] = ['id']) =>
  catchAsync(async (req, res, next) => {
    const numricParams = ['id', 'type', 'author_id', 'category_id']

    requiredParams.forEach((paramKey) => {
      const param = req.params[paramKey]

      if (numricParams.includes(paramKey) && isNaN(Number(param)))
        return next(
          new AppError(`Invalid value: ${paramKey} must be a number`, 400)
        )

      if (!param)
        return next(
          new AppError(`Missing required parameter: ${paramKey}`, 400)
        )
    })

    next()
  })

export const extractQueryFilters = (
  table: string,
  whereClause: string = '',
  isParentId: boolean = false
) =>
  catchAsync(async (req, res, next) => {
    const { id } = req.params
    const filters = []
    const values = []

    if (id && isParentId) values.push(id) // we don't push into filter here because we have already whereClause in this case // that's for get chapters that related to manga id, maybe this will usefull for other related tables
    if (req.query.author && table === 'manga') {
      filters.push('author = ?')
      const authorQuery = req.query.author
      let author = ''

      if (typeof authorQuery === 'string') {
        author = authorQuery
          .split('_')
          .map(
            (name: string) => name.charAt(0).toUpperCase() + name.substring(1)
          )
          .join(' ')
      }

      values.push(author)
    }
    if (req.query.releaseYear && table === 'manga') {
      filters.push('releaseDate = ?')
      values.push(req.query.releaseYear)
    }

    req.filtersClause = !whereClause
      ? filters.length > 0
        ? `WHERE ${filters.join('AND ')}`
        : ''
      : filters.length > 0
        ? whereClause + ` AND ${filters.join('AND ')}`
        : whereClause

    req.filtingVlaues = values

    next()
  })

// this middleware basically works only with update and create handler
export const sanitizeBodyFields = (
  state: string = 'update',
  unwantedFields: string[] = []
) =>
  catchAsync(async (req, res, next) => {
    if (Object.keys(req.body).length === 0)
      return next(
        new AppError(`طلب سيء: طلبك فارغ. يرجى تقديم الحقول المناسبة`, 400)
      )

    const defaulFields = ['id', 'createdAt', 'updatedAt', ...unwantedFields]

    // Explanation: skip 'id', 'created_at', 'updated_at', and other property in the next handler
    const fields = Object.fromEntries(
      Object.entries(req.body).filter(
        ([key, value]) => !defaulFields.includes(key) || !value
      )
    )

    if (Object.keys(fields).length === 0 && Object.keys(req.body).length > 0)
      return next(new AppError(`غير مسموح لك بتحديث أو إضافة بعض الحقول`, 400))

    req.fieldsQuery =
      state === 'update'
        ? Object.keys(fields)
            .map((key) => `${key} = ?`)
            .join(', ') // if update: slug = ?, image = ?, ... for UPDATE STATEMENT
        : Object.keys(fields).join(', ') // if add: slug, image, ... for INSERT STATEMENT

    req.valuesQuery = Object.values(fields) || []

    req.sanitizedBody = fields as RequestBody

    next()
  })
