import { plainToInstance } from 'class-transformer'
import { RequestBody } from '../types/filter.type'
import { CommentableTypes } from '../types/review-comment.type'
import AppError from '../utils/appError.class'
import catchAsync from '../utils/catchAsync'
import { validate } from 'class-validator'
import { getAllConstraints } from '../utils/helperFuns'

type ReqParams = {
  param: string
  isNumric: boolean
}

export const validRequiredParams = (
  requiredParams: ReqParams[] = [{ param: 'id', isNumric: true }]
) =>
  catchAsync(async (req, res, next) => {
    requiredParams.forEach((r) => {
      const param = req.params[r.param]

      if (r.isNumric && isNaN(Number(param)))
        return next(
          new AppError(`Invalid value: ${r.param} must be a number`, 400)
        )

      if (!param)
        return next(new AppError(`Missing required parameter: ${r.param}`, 400))
    })

    next()
  })

export const validateBodyDto = (dtoClass: any) =>
  catchAsync(async (req, res, next) => {
    if (Object.keys(req.body).length === 0)
      return next(
        new AppError(
          'Bad request: Your request is empty. Please provide the require fields',
          400
        )
      )

    const dtoObj = plainToInstance(dtoClass, req.body, {
      excludeExtraneousValues: true,
      enableImplicitConversion: true,
      exposeDefaultValues: true
    })

    // if (Object.keys(dtoObj).length === 0 && Object.keys(req.body).length > 0)
    //   return next(new AppError(`You are not allowed to  غير مسموح لك بتحديث أو إضافة بعض الحقول`, 400))

    const errors = await validate(dtoObj)

    if (errors.length > 0) {
      const formatted = errors.map((err) => {
        const constraints = getAllConstraints(err)
        return constraints ? Object.values(constraints).join(' + ') : ''
      })

      return next(new AppError(formatted.join(' + '), 404))
    }

    req.body = dtoObj

    next()
  })

// this middleware basically works only with update and create handler
export const sanitizeBodyFields = (unwantedFields: string[] = []) =>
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
