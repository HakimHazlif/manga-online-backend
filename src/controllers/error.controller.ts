import { Request, Response, NextFunction } from 'express'
import HttpError from '../common/interfaces/HttpError'
import AppError from '../utils/error/AppError'
import { matchRexegError } from '../utils/helperFuns'
import { configController } from '../config/instances'
import { handlePrismaDuplicateError } from '../adapters/prisma/error/handleDuplicate.error'
import { handlePrismaLongEntryError } from '../adapters/prisma/error/handleLongEntry.error'
import { handleWhereConditionNotFoundError } from '../adapters/prisma/error/handleNotFound.error'
import { handleForeignKeyConstraintError } from '../adapters/prisma/error/handleForeignKey.error'
import { handleInvalidValueError } from '../adapters/prisma/error/handleInvalidValue.error'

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
  let error = { ...err }
  error.message = err.message // I have to add this because I send error from userService

  console.log('ERROR:', error)

  switch (error.code) {
    case 'P2000': {
      error = handlePrismaLongEntryError(error)
      break
    }
    case 'P2001':
      error = handleWhereConditionNotFoundError(error)
      break
    case 'P2002':
      error = handlePrismaDuplicateError(error)
      break
    case 'P2003':
      error = handleForeignKeyConstraintError(error)
      break
    case 'P2005':
    case 'P2006':
      error = handleInvalidValueError(error, error.code)
      break
    case 'P2004':
      error = new AppError('حدث خطأ ما. يرجى المحاولة لاحقا', 500)
  }

  if (error.message === 'jwt expired') {
    error = new AppError('جلستك انتهت. رجاء سجل دخولك مجددا', 401)
  }
  if (error.name === 'JsonWebTokenError') error = handleJWTError()
  if (error.name === 'TokenExpiredError') error = handleJWTExpiredError()

  if (configController.nodeEnv === 'production') {
    sendErrorProd(error, res)
  } else {
    sendErrorDev(err, res)
  }
}
// export default (
//   err: HttpError,
//   req: Request,
//   res: Response,
//   next: NextFunction
// ) => {
//   err.statusCode = err.statusCode || 500
//   err.status = err.status || 'error'
//   let error = { ...err }
//   error.message = err.message // I have to add this because I send error from userService

//   console.log('ERROR:', error)

//   if (configController.nodeEnv === 'production') {
//     switch (error.code) {
//       case 'ER_DUP_ENTRY':
//         error = handleDuplicateEntryDB(error)
//         break
//       case 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD':
//         error = handleInvalidValueTypeDB(error)
//         break
//       case 'ER_TRUNCATED_WRONG_VALUE':
//         error = handleTruncatedValueDB(error)
//       case 'ER_NO_DEFAULT_FOR_FIELD':
//         error = handleRequiredFields(error)
//         break
//       case 'ER_BAD_FIELD_ERROR':
//         error = handleUnknownColumnDB(error)
//         break
//       case 'ER_BAD_NULL_ERROR':
//         error = handleNullEntryDB(error)
//         break
//       case 'ER_DATA_TOO_LONG':
//         error = handleLongEntryDB(error)
//         break
//       case 'ER_ROW_IS_REFERENCED_2':
//         error = new AppError(
//           'مرجع غير صالح: لا يمكن لهذا العنصر أن يحذف لأنه مرجع لسجل آخر',
//           409
//         )
//         break
//       case 'ER_NO_REFERENCED_ROW_2':
//         error = new AppError(
//           'مرجع غير صالح: لعلك تريد إدخال بيانات غير ذا صلة وبدون مرجع سليم',
//           400
//         )
//         break
//       case 'ER_CHECK_CONSTRAINT_VIOLATED':
//         error = handleCheckViolatedDB(error)
//         break
//       case 'WARN_DATA_TRUNCATED':
//         error = handleDataTruncatedDB(error)
//     }

//     if (error.message === 'jwt expired') {
//       error = new AppError('جلستك انتهت. رجاء سجل دخولك مجددا', 401)
//     }
//     if (error.name === 'JsonWebTokenError') error = handleJWTError()
//     if (error.name === 'TokenExpiredError') error = handleJWTExpiredError()

//     sendErrorProd(error, res)
//   } else {
//     sendErrorDev(err, res)
//   }
// }
