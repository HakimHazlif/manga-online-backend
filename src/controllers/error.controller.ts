import { Request, Response, NextFunction } from 'express'
import HttpError from '../common/interfaces/HttpError'
import AppError from '../utils/error/AppError'
import { configController } from '../config/instances'
import { handlePrismaDuplicateError } from '../adapters/prisma/error/handleDuplicate.error'
import { handlePrismaLongEntryError } from '../adapters/prisma/error/handleLongEntry.error'
import { handleWhereConditionNotFoundError } from '../adapters/prisma/error/handleNotFound.error'
import { handleForeignKeyConstraintError } from '../adapters/prisma/error/handleForeignKey.error'
import { handleInvalidValueError } from '../adapters/prisma/error/handleInvalidValue.error'
import { handleMulterError } from '../utils/error/handleMulter.error'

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
    case 'P2007':
      error = new AppError('خطأ في التحقق من البيانات', 400)
      break
    case 'P2004':
      error = new AppError('حدث خطأ ما. يرجى المحاولة لاحقا', 500)
  }

  if (error.message === 'jwt expired') {
    error = new AppError('جلستك انتهت. رجاء سجل دخولك مجددا', 401)
  }
  if (error.name === 'JsonWebTokenError') error = handleJWTError()
  if (error.name === 'TokenExpiredError') error = handleJWTExpiredError()
  if (err.name === 'MulterError') error = handleMulterError(err.code)

  if (
    configController.nodeEnv === 'production' ||
    configController.nodeEnv === 'e2e'
  ) {
    sendErrorProd(error, res)
  } else {
    sendErrorDev(err, res)
  }
}
