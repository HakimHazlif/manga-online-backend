import AppError from '../../utils/error/AppError'
import catchAsync from '../../utils/catchAsync'
import { validateDto } from './validateDto.helper'

export const validateBodyDto = (
  dtoClass: any,
  { allowEmptyObject = false }: { allowEmptyObject?: boolean } = {}
) =>
  catchAsync(async (req, res, next) => {
    if (Object.keys(req.body).length === 0 && !allowEmptyObject)
      return next(
        new AppError('طلب سيء: طلبك فارغ. رجاء قدم الحقول المطلوبة', 400)
      )
    req.body = await validateDto(dtoClass, req.body)

    next()
  })

export function trimStrings(value: unknown): unknown {
  if (typeof value === 'string') return value.trim()

  if (Array.isArray(value)) {
    return value.map(trimStrings)
  }

  if (value && typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      Object.assign(value, { [key]: trimStrings(val) })
    }
  }

  return value
}
