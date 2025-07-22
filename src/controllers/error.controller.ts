import { Request, Response, NextFunction } from 'express'
import HttpError from '../types/error.types'
import AppError from '../utils/appError'

const handleDuplicateEntryDB = (err: HttpError) => {
  const regex = /Duplicate entry '(.+?)' for key '(.+?)'/
  const match = err.message.match(regex)

  if (!match) {
    return new AppError('Database duplicate entry error', 401)
  }

  const [_, duplicateValue] = match

  return new AppError(
    `Duplicate value: ${duplicateValue}. Please use another value!`,
    400
  )
}

const handleInvalidValueTypeDB = (err: HttpError) => {
  const regex = /'(.+?)' for column '(.+?)'/
  const match = err.message.match(regex)

  if (!match) {
    return new AppError('Invalid value: Please check your data.', 400)
  }

  const [_, incorrectValue, column] = match

  return new AppError(
    `Invalid value: The value '${incorrectValue}' is not valid for '${column.replace('_', ' ')}'. Please enter a valid value.`,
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
    return new AppError(
      'Invalid filed: A such field does not exist in the database',
      400
    )
  }

  const [_, wrongColumn] = match

  return new AppError(
    `Invalid field: '${wrongColumn}' does not exist in the database.`,
    401
  )
}

const handleTruncatedValueDB = (err: HttpError) => {
  const regex = /Truncated incorrect DOUBLE value: '(.+?)'/
  const match = err.message.match(regex)

  if (!match) {
    return new AppError('Invalid value: A such field cannot be null', 400)
  }

  const [_, wrongValue] = match

  return new AppError(
    `Invalid Value: '${wrongValue}' is not valid. Please enter a valid value.`,
    401
  )
}

const handleNullEntryDB = (err: HttpError) => {
  const regex = /Column '(.+?)' cannot be null/
  const match = err.message.match(regex)

  if (!match) {
    return new AppError('Invalid value: A such field cannot be null', 400)
  }

  const [_, column] = match

  return new AppError(
    `Invalid value: ${column} cannot be null. please enter a valid value!`,
    400
  )
}

const handleLongEntryDB = (err: HttpError) => {
  const regex = /Data too long for column '(.+?)'/
  const match = err.message.match(regex)

  if (!match) {
    return new AppError('Invalid value: Too long data', 400)
  }

  const [_, column] = match

  return new AppError(
    `Invalid value: The value for "${column}" exceeds the maximum allowed length`,
    400
  )
}

const handleJWTError = () =>
  new AppError('Invalid token. Please log in again!', 401)

const handleJWTExpiredError = () =>
  new AppError('Your token has expired!. Please log in again!', 401)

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
          'Invalid reference: This item cannot be deleted because it is referenced in other records.',
          409
        )
        break
      case 'ER_NO_REFERENCED_ROW_2':
        error = new AppError(
          'Invalid reference: the related item does not exist.',
          400
        )
        break
    }

    if (error.message === 'jwt expired') {
      error = new AppError(
        'Your session has expired. Please log in again.',
        401
      )
    }
    if (error.name === 'JsonWebTokenError') error = handleJWTError()
    if (error.name === 'TokenExpiredError') error = handleJWTExpiredError()

    sendErrorProd(error, res)
  }
}
