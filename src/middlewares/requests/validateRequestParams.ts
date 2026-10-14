import AppError from '../../utils/error/AppError'
import catchAsync from '../../utils/catchAsync'
import { validateDto } from './validateDto.helper'
import { IsNotEmpty, IsString, IsUUID } from 'class-validator'
import { Expose } from 'class-transformer'

class DefaultParams {
  @Expose()
  @IsNotEmpty()
  @IsUUID()
  id: string
}

export const validRequiredParams = (dtoClass: any = DefaultParams) =>
  catchAsync(async (req, res, next) => {
    if (Object.keys(req.params).length === 0)
      return next(
        new AppError('طلب سيء: طلبك فارغ. رجاء قدم الحقول المطلوبة', 400)
      )
    req.params = await validateDto(dtoClass, req.params)

    next()
  })
