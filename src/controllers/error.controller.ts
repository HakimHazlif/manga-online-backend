import { Request, Response, NextFunction } from 'express'
import HttpError from '../common/interfaces/HttpError'
import AppError from '../utils/error/AppError'
import { matchRexegError } from '../utils/helperFuns'
import { configController } from '../config/instances'

const handleDuplicateEntryDB = (err: HttpError) => {
  const regex = /Duplicate entry '(.+?)' for key '(.+?)'/

  const [_, duplicateValue, key] = matchRexegError(
    regex,
    err.sqlMessage,
    'إدخال مكرر'
  )

  if (key === 'users.users_username_unique')
    return new AppError('اسم المستخدم مستعمل بالفعل. يرجى استعمال اسم آخر', 400)
  if (key === 'users.users_email_unique')
    return new AppError(
      'البريد الالكتروني مستعمل بالفعل. يرجى استعمال بريد الكتروني آخر',
      400
    )

  return new AppError(
    `إدخال مكرر: '${duplicateValue}'. يرجى استعمال قيمة أخرى`,
    400
  )
}

const handleCheckViolatedDB = (err: HttpError) => {
  const regex = /Check constraint '(.+?)' is violated./

  const [_, incorrectValue] = matchRexegError(
    regex,
    err.sqlMessage,
    'قيمة غير صالحة: قمت بخرق أحد الشروط الضرورية'
  )

  if (incorrectValue === 'reviews_chk_1')
    return new AppError('لا بد أن يكون التقييم أقل من 10 وأكبر من 0', 400)

  return new AppError(`يجب أن يتحقق شرط ${incorrectValue}`, 400)
}

const handleInvalidValueTypeDB = (err: HttpError) => {
  const regex = /'(.+?)' for column '(.+?)'/

  const [_, incorrectValue, column] = matchRexegError(
    regex,
    err.sqlMessage,
    'قيمة غير صالحة: رجاء تحقق من بياناتك'
  )

  return new AppError(
    `قيمة غير صالحة: '${incorrectValue}'غير صالح لـ '${column.replace('_', ' ')}'. رجاء أدخل قيمة صالحة`,
    400
  )
}

const handleRequiredFields = (err: HttpError) => {
  const regex = /Field '(.+?)' doesn't have a default value/

  const [_, field] = matchRexegError(
    regex,
    err.sqlMessage,
    'أحد الحقول المطلوبة مفقود'
  )

  return new AppError(`أحد الحقول المطلوبة مفقود: '${field}'`, 400)
}

const handleUnknownColumnDB = (err: HttpError) => {
  const regex = /Unknown column '(.+?)' in '(.+?)'/

  const [_, wrongColumn] = matchRexegError(
    regex,
    err.sqlMessage,
    'إدخال غير صالح: ثمة حقل غير موجود في قاعدة البيانات'
  )

  return new AppError(
    `إدخال غير صالح: '${wrongColumn}' غير موجود في قاعدة البيانات`,
    401
  )
}

const handleTruncatedValueDB = (err: HttpError) => {
  const regex = /Truncated incorrect DOUBLE value: '(.+?)'/

  const [_, wrongValue] = matchRexegError(
    regex,
    err.sqlMessage,
    'قيمة غير صالحة: لا يمكن أن يكون ثمة حقل فارغ'
  )

  return new AppError(
    `قيمة غير صالحة: '${wrongValue}' غير صالح. رجاء أدخل قيمة صالحة`,
    401
  )
}

const handleNullEntryDB = (err: HttpError) => {
  const regex = /Column '(.+?)' cannot be null/
  const [_, column] = matchRexegError(
    regex,
    err.sqlMessage,
    'قيمة غير صالحة: لا يمكن أن يكون ثمة حقل فارغ'
  )

  return new AppError(`قيمة غير صالحة: '${column}' لا يمكن أن يكون فارغا`, 400)
}

const handleLongEntryDB = (err: HttpError) => {
  const regex = /Data too long for column '(.+?)'/

  const [_, column] = matchRexegError(
    regex,
    err.sqlMessage,
    'قيمة غير صالحة: بيانات طويلة للغاية'
  )

  return new AppError(
    `قيمة غير صالحة: القيمة في "${column}" تجاوزت الحد المسموح به`,
    400
  )
}

const handleDataTruncatedDB = (err: HttpError) => {
  const regex = /column '(.+?)' at/

  const [_, column] = matchRexegError(
    regex,
    err.sqlMessage,
    'قيمة غير صالحة: لقد أدخلت قيمة غير مصنفة كقيمة صالحة'
  )
  return new AppError(
    `قيمة غير صالحة: لقد أدخلت قيمة غير مصنفة كقيمة صالحة ل${column}`,
    400
  )
}

const handleJWTError = () =>
  new AppError('الرمز المميز غير صالح: رجاء سجل دخولك مجددا', 401)

const handleJWTExpiredError = () =>
  new AppError('رمزك المميز انتهت صلاحيته. سجل دخولك مجددا', 401)

const sendErrorDev = (err: HttpError, res: Response) => {
  res.status(err.statusCode).json({
    status: err.status,
    error: err,
    message: err.message,
    stack: err.stack
  })
}

const sendErrorProd = (err: HttpError, res: Response) => {
  if (err.isOperational)
    res.status(err.statusCode).json({
      status: err.status,
      message: err.message
    })
  else {
    console.log('ERROR:', err)

    res.status(500).json({
      status: 'error',
      message: 'ثمة خطأ وقع'
    })
  }
}

export default (
  err: HttpError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  err.statusCode = err.statusCode || 500
  err.status = err.status || 'error'

  if (configController.nodeEnv === 'development') {
    sendErrorDev(err, res)
  } else if (configController.nodeEnv === 'production') {
    let error = { ...err }
    error.message = err.message // I have to add this because I send error from userService

    switch (error.code) {
      case 'ER_DUP_ENTRY':
        error = handleDuplicateEntryDB(error)
        break
      case 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD':
        error = handleInvalidValueTypeDB(error)
        break
      case 'ER_TRUNCATED_WRONG_VALUE':
        error = handleTruncatedValueDB(error)
      case 'ER_NO_DEFAULT_FOR_FIELD':
        error = handleRequiredFields(error)
        break
      case 'ER_BAD_FIELD_ERROR':
        error = handleUnknownColumnDB(error)
        break
      case 'ER_BAD_NULL_ERROR':
        error = handleNullEntryDB(error)
        break
      case 'ER_DATA_TOO_LONG':
        error = handleLongEntryDB(error)
        break
      case 'ER_ROW_IS_REFERENCED_2':
        error = new AppError(
          'مرجع غير صالح: لا يمكن لهذا العنصر أن يحذف لأنه مرجع لسجل آخر',
          409
        )
        break
      case 'ER_NO_REFERENCED_ROW_2':
        error = new AppError(
          'مرجع غير صالح: لعلك تريد إدخال بيانات غير ذا صلة وبدون مرجع سليم',
          400
        )
        break
      case 'ER_CHECK_CONSTRAINT_VIOLATED':
        error = handleCheckViolatedDB(error)
        break
      case 'WARN_DATA_TRUNCATED':
        error = handleDataTruncatedDB(error)
    }

    if (error.message === 'jwt expired') {
      error = new AppError('جلستك انتهت. رجاء سجل دخولك مجددا', 401)
    }
    if (error.name === 'JsonWebTokenError') error = handleJWTError()
    if (error.name === 'TokenExpiredError') error = handleJWTExpiredError()

    sendErrorProd(error, res)
  }
}
