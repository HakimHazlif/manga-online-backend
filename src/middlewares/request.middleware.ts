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

    req.sanitizedBody = fields as RequestBody

    next()
  })
