import { plainToInstance } from 'class-transformer'
import AppError from '../../utils/appError.class'
import catchAsync from '../../utils/catchAsync'
import { validate } from 'class-validator'
import { getAllConstraints } from '../../utils/helperFuns'

export const validateBodyDto = (dtoClass: any) =>
  catchAsync(async (req, res, next) => {
    if (Object.keys(req.body).length === 0)
      return next(
        new AppError('طلب سيء: طلبك فارغ. رجاء قدم الحقول المطلوبة', 400)
      )

    const dtoObj = plainToInstance(dtoClass, req.body, {
      excludeExtraneousValues: true
    })

    if (Object.keys(dtoObj).length === 0 && Object.keys(req.body).length > 0)
      return next(
        new AppError(
          `غير مسموح لك بتحديث أو إضافة هذه الحقول: ${Object.keys(req.body).join(', ')}`,
          400
        )
      )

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
