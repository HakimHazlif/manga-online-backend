import HttpError from '../../../common/interfaces/HttpError'
import { matchRexegError } from '../../../utils/helperFuns'
import AppError from '../../../utils/error/AppError'

export const handleForeignKeyConstraintError = (err: HttpError) => {
  // Driver adapters report a "constraint", the older engine reported a "field"
  const regex =
    /Foreign key constraint violated on the (?:field|constraint): `(.+?)`/
  const [_, constraint] = matchRexegError(
    regex,
    err.message,
    'مرجع غير صالح: لا يمكن كتابة السجل لأنه مرجع لسجل آخر',
    409
  )

  // Raised when a bound category is deleted, or a missing one is bound
  if (constraint === 'fk_categoryId_category_categoryManga')
    return new AppError(
      'تعذر إتمام العملية: التصنيف مرتبط بمانجا أو لم يعد موجودا',
      409
    )

  // each foreign key constraint must be named in the format: fk_column_reference_table
  const [fk, column, reference] = constraint.split('_')

  if (fk === 'fk' && column && reference) {
    return new AppError(
      `لا يمكن كتابة السجل: ${column} في ${reference} مرجع لسجل آخر`,
      409
    )
  }

  return new AppError(
    'مرجع غير صالح: لا يمكن كتابة السجل لأنه مرجع لسجل آخر',
    409
  )
}
