import { Request, Response, NextFunction } from 'express'
import HttpError from '../types/error'
import AppError from '../utils/appError'

const handleDuplicateEntryDB = (err: HttpError) => {
  if (!err.sqlMessage) {
    return new AppError('Database duplicate entry error', 401)
  }

  const regex = /Duplicate entry '(.+?)' for key '(.+?)'/
  const match = err.sqlMessage.match(regex)

  if (!match) {
    return new AppError('Database duplicate entry error', 401)
  }

  const [_, duplicateValue, keyName] = match

  return new AppError(
    `Duplicate field value: ${duplicateValue}. Please use another value!`,
    401
  )
}

const handleRequiredFields = (err: HttpError) => {
  const regex = /Field '(.+?)' doesn't have a default value/
  const match = err.message.match(regex)

  if (!match) {
    return new AppError('Missing required field', 400)
  }

  const [_, field] = match

  return new AppError(`Missing required field: ${field}`, 400)
}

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
      message: 'Something went wrong!'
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

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(err, res)
  } else if (process.env.NODE_ENV === 'production') {
    let error = { ...err }

    if (error.code === 'ER_DUP_ENTRY') error = handleDuplicateEntryDB(error)
    if (error.code === 'ER_NO_DEFAULT_FOR_FIELD')
      error = handleRequiredFields(error)

    sendErrorProd(error, res)
  }
}
