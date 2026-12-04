import HttpError from '../../../common/interfaces/HttpError'
import AppError from '../../../utils/error/AppError'

export const handlePrismaLongEntryError = (err: HttpError) => {
  const column = err.meta?.column_name

  if (column) {
    return new AppError(
      `قيمة غير صالحة: القيمة في "${column}" تجاوزت الحد المسموح به`,
      400
    )
  }

  return new AppError('قيمة غير صالحة: بيانات طويلة للغاية', 400)
}
