import { Request, Response, NextFunction } from 'express'
import HttpError from '../types/error'
import AppError from '../utils/appError'

const handleDuplicateEntryDB = (err: HttpError) => {
  const regex = /Duplicate entry '(.+?)' for key '(.+?)'/
  const match = err.message.match(regex)

  if (!match) {
    return new AppError('Database duplicate entry error', 401)
  }

  const [_, duplicateValue] = match

  return new AppError(
    `Duplicate field value: ${duplicateValue}. Please use another value!`,
    400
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

const handleUnknownColumnDB = (err: HttpError) => {
  const regex = /Unknown column '(.+?)' in '(.+?)'/
  const match = err.message.match(regex)

  if (!match) {
    return new AppError('A such field does not exist in the database', 400)
  }

  const [_, wrongColumn] = match

  return new AppError(
    `Invalid field: '${wrongColumn}' does not exist in the database.`,
    401
  )
}

const handleNullEntryDB = (err: HttpError) => {
  const regex = /Column '(.+?)' cannot be null/
  const match = err.message.match(regex)

  if (!match) {
    return new AppError('A such field cannot be null', 400)
  }

  const [_, column] = match

  return new AppError(
    `Invalid filed: ${column} cannot be null. please enter a valid value!`,
    400
  )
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
    if (error.code === 'ER_BAD_FIELD_ERROR')
      error = handleUnknownColumnDB(error)
    if (error.code === 'ER_BAD_NULL_ERROR') error = handleNullEntryDB(error)

    sendErrorProd(error, res)
  }
}
