import HttpError from '../../../common/interfaces/HttpError'
import AppError from '../../../utils/error/AppError'
import { matchRexegError } from '../../../utils/helperFuns'

export function handleInvalidValueError(
  err: HttpError,
  code: 'P2005' | 'P2006'
) {
  const { value, field } = extractInvalidValueError(err, code)

  if (value && field)
    return new AppError(`القيمة ${value} غير صالحة للحقل ${field}`, 400)
  else return new AppError('قيمة غير صالحة', 400)
}

export function extractInvalidValueError(
  err: HttpError,
  code: 'P2005' | 'P2006'
): { value: string | null; field: string | null } {
  switch (code) {
    case 'P2005': {
      const regex =
        /The value `(.+?)` stored in the database for the field `(.+?)` is invalid for the field's type/
      const [_, value, field] = matchRexegError(
        regex,
        err.message,
        'قيمة غير صالحة'
      )

      return { value, field }
    }
    case 'P2006': {
      const regex =
        /The provided value `(.+?)` for `(.+?)` field `(.+?)` is not valid/

      const [_, value, model, field] = matchRexegError(
        regex,
        err.message,
        'قيمة غير صالحة'
      )

      return { value, field }
    }
    default:
      return { value: null, field: null }
  }
}
