import AppError from '../../utils/error/AppError'
import catchAsync from '../../utils/catchAsync'
import { validateDto } from './validateDto.helper'

export const validateBodyDto = (dtoClass: any) =>
  catchAsync(async (req, res, next) => {
    if (Object.keys(req.body).length === 0)
      return next(
        new AppError('طلب سيء: طلبك فارغ. رجاء قدم الحقول المطلوبة', 400)
      )

    req.body = await validateDto(dtoClass, req.body)

    next()
  })
