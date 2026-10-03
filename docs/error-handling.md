# Error Handling

## Table of Contents

- [Overview](#overview)
- [Error Flow](#error-flow)
- [`AppError`](#apperror)
- [Throwing Errors](#throwing-errors)
- [`catchAsync`](#catchasync)
- [Route Not Found](#route-not-found)
- [Global Error Handler](#global-error-handler)
  - [Development vs Production](#development-vs-production)
  - [Database Errors](#database-errors)
  - [Authentication Errors](#authentication-errors)
  - [Error Response Shape](#error-response-shape)
- [Known Limitations](#known-limitations)
- [Summary](#summary)

## Overview

Every error in the application ends up in one place: the **global error handler**. Controllers, services, and middleware never build error responses by themselves; they create an `AppError` (or let an unexpected exception bubble up) and the handler turns it into a consistent JSON response.

| Component            | Responsibility                                                            |
| -------------------- | ------------------------------------------------------------------------- |
| `AppError`           | Represents an expected (operational) error with an HTTP status code       |
| `catchAsync`         | Forwards rejected promises of async handlers to the error handler         |
| 404 middleware       | Turns an unknown route into an `AppError`                                 |
| `globalErrorHandler` | Translates errors (including database and JWT errors) into HTTP responses |

## Error Flow

```mermaid
graph TD
    A[Controller / Service / Middleware] -->|throw or next&#40;err&#41;| B[catchAsync]
    B -->|next&#40;err&#41;| C[Global Error Handler]
    D[Unknown route] -->|AppError 404| C
    C --> E{NODE_ENV}
    E -->|development| F[Full error + stack]
    E -->|production| G[Translated, safe message]
```

## `AppError`

`AppError` extends the built-in `Error`. It is the only error class application code should throw on purpose.

```ts
class AppError extends Error {
  statusCode: number
  status: string
  isOperational: boolean

  constructor(message: string, statusCode: number) {
    super(message)

    this.statusCode = statusCode
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error'
    this.isOperational = true

    Error.captureStackTrace(this, this.constructor)
  }
}

export default AppError
```

| Property        | Description                                                                             |
| --------------- | --------------------------------------------------------------------------------------- |
| `message`       | The text sent to the client (written in Arabic across the application)                  |
| `statusCode`    | The HTTP status code                                                                    |
| `status`        | `'fail'` for 4xx codes (client mistakes), `'error'` for everything else                 |
| `isOperational` | Always `true`; marks the error as expected so its message is safe to show to the client |

## Throwing Errors

Inside a controller handler, pass the error to `next`:

```ts
if (!result) return next(new AppError(`Item with ID: ${id} not found`, 404))
```

Inside a service (or any helper), throw it. `catchAsync` makes sure it reaches the handler. `BaseService.findOneOrFail` does exactly this when an entity does not exist:

```ts
throw new AppError(`...${this.table}...`, 404)
```

Use 4xx codes for problems caused by the request (validation, missing data, permissions) and 5xx codes for problems on the server side.

## `catchAsync`

`catchAsync` wraps an async route handler so that a rejected promise is passed to `next` instead of becoming an unhandled rejection. Every `BaseController` handler is wrapped with it.

```ts
import { NextFunction, Response } from 'express'
import HttpRequest from '../common/interfaces/HttpRequest'

export default (
    fn: (req: HttpRequest, res: Response, next: NextFunction) => Promise<void>
  ) =>
  (req: HttpRequest, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next)
```

```ts
getTrending = catchAsync(async (req, res, next) => {
  const results = await this.service.getTrending() // a rejection here goes to the error handler
  new OkResponse(res, results).send()
})
```

The handler passed to `catchAsync` must be `async`. Errors thrown in plain synchronous middleware are already caught by Express.

## Route Not Found

After all routes are registered, a fallback middleware creates a 404 `AppError` for any request that matched nothing, and the global error handler is registered last:

```ts
const app = express()
// Middlewares and APIs
app.use((req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404))
})

app.use(globalErrorHandler)

export { app, server, io }
```

## Global Error Handler

The handler lives in `error.controller.ts`. Express recognizes it as an error handler because it takes four parameters.

```ts
export default (
  err: HttpError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  err.statusCode = err.statusCode || 500
  err.status = err.status || 'error'

  if (configController.nodeEnv === 'production') {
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
        break
      case 'ER_NO_DEFAULT_FOR_FIELD':
        error = handleRequiredFields(error)
        break
      // ... remaining database codes, see the table below
    }

    if (error.message === 'jwt expired') {
      error = new AppError('جلستك انتهت. رجاء سجل دخولك مجددا', 401)
    }
    if (error.name === 'JsonWebTokenError') error = handleJWTError()
    if (error.name === 'TokenExpiredError') error = handleJWTExpiredError()

    sendErrorProd(error, res)
  } else {
    sendErrorDev(err, res)
  }
}
```

### Development vs Production

| Environment   | Behavior                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `development` | `sendErrorDev`: responds with `status`, `error` (the full error object), `message` and `stack`. Nothing is translated |
| `production`  | Database and JWT errors are translated into `AppError`s, then `sendErrorProd` responds                                |

In production `sendErrorProd` distinguishes two kinds of errors:

- **Operational errors** (`isOperational === true`): the client receives `status` and the error's own `message`.
- **Programming or unknown errors**: the error is logged on the server and the client only receives a generic `500` response (`"ثمة خطأ وقع"`). Internal details never leave the server.

### Database Errors

In production the handler inspects `error.code` (a MySQL error code) and replaces the raw database error with a readable `AppError`. Values such as the column name or the duplicated value are extracted from the MySQL message (`sqlMessage`) with a regular expression and placed in the Arabic message.

| MySQL code                           | Helper                     | Status | Meaning                                                        |
| ------------------------------------ | -------------------------- | ------ | -------------------------------------------------------------- |
| `ER_DUP_ENTRY`                       | `handleDuplicateEntryDB`   | 400    | Duplicate value; has dedicated messages for username and email |
| `ER_TRUNCATED_WRONG_VALUE_FOR_FIELD` | `handleInvalidValueTypeDB` | 400    | A value of the wrong type for a column                         |
| `ER_TRUNCATED_WRONG_VALUE`           | `handleTruncatedValueDB`   | 401    | An incorrect value was truncated                               |
| `ER_NO_DEFAULT_FOR_FIELD`            | `handleRequiredFields`     | 400    | A required field is missing                                    |
| `ER_BAD_FIELD_ERROR`                 | `handleUnknownColumnDB`    | 401    | Unknown column                                                 |
| `ER_BAD_NULL_ERROR`                  | `handleNullEntryDB`        | 400    | A column cannot be null                                        |
| `ER_DATA_TOO_LONG`                   | `handleLongEntryDB`        | 400    | Value longer than the column allows                            |
| `ER_ROW_IS_REFERENCED_2`             | inline                     | 409    | The row cannot be deleted because another row references it    |
| `ER_NO_REFERENCED_ROW_2`             | inline                     | 400    | The referenced row does not exist                              |
| `ER_CHECK_CONSTRAINT_VIOLATED`       | `handleCheckViolatedDB`    | 400    | A `CHECK` constraint failed (e.g. the review rating range)     |
| `WARN_DATA_TRUNCATED`                | `handleDataTruncatedDB`    | 400    | The value is not a valid value for the column                  |

A typical helper looks like this:

```ts
const handleNullEntryDB = (err: HttpError) => {
  const regex = /Column '(.+?)' cannot be null/
  const [_, column] = matchRexegError(
    regex,
    err.sqlMessage,
    'قيمة غير صالحة: لا يمكن أن يكون ثمة حقل فارغ'
  )

  return new AppError(`قيمة غير صالحة: '${column}' لا يمكن أن يكون فارغا`, 400)
}
```

### Authentication Errors

| Condition                            | Result                                               |
| ------------------------------------ | ---------------------------------------------------- |
| `error.message === 'jwt expired'`    | `AppError('جلستك انتهت. رجاء سجل دخولك مجددا', 401)` |
| `error.name === 'JsonWebTokenError'` | `handleJWTError()`: invalid token, 401               |
| `error.name === 'TokenExpiredError'` | `handleJWTExpiredError()`: expired token, 401        |

### Error Response Shape

```json
// Production, operational error
{
  "status": "fail",
  "message": "Item with ID: 123 not found"
}
```

```json
// Production, unexpected error
{
  "status": "error",
  "message": "ثمة خطأ وقع"
}
```

```json
// Development
{
  "status": "fail",
  "error": { "...": "the full error object" },
  "message": "Item with ID: 123 not found",
  "stack": "Error: ..."
}
```

Successful responses use `"status": "success"`; see [Response Handling](./response-handling.md).

## Known Limitations

- **The database translation is MySQL-specific.** It reads MySQL codes (`ER_*`) and messages, so it only works for TypeORM on MySQL. Prisma reports its own error codes (for example `P2002` for a unique constraint), which are not translated yet. This conflicts with the goal of keeping the application independent of the ORM (see [Architecture](./architecture.md)); the translation should eventually move into the ORM adapters.
- **Translation only happens in production.** In development, database errors are returned raw.
- **Only `AppError` is treated as safe.** Any other error that reaches the handler in production becomes a generic 500, even when it carries its own status code.

## Summary

- Throw `AppError` for expected problems; use 4xx for client mistakes.
- Wrap async handlers with `catchAsync` so rejections reach the handler.
- Register the 404 middleware after the routes and the global error handler last.
- In production only operational errors expose their message; everything else becomes a generic 500.
- Database error translation currently supports MySQL only.
