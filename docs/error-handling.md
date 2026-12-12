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

| Component            | Responsibility                                                                |
| -------------------- | ----------------------------------------------------------------------------- |
| `AppError`           | Represents an expected (operational) error with an HTTP status code           |
| `catchAsync`         | Forwards rejected promises of async handlers to the error handler             |
| 404 middleware       | Turns an unknown route into an `AppError`                                     |
| `globalErrorHandler` | Translates errors (Prisma database errors and JWT errors) into HTTP responses |

## Error Flow

```mermaid
graph TD
    A[Controller / Service / Middleware] -->|throw or next| B[catchAsync]
    B -->|next| C[Global Error Handler]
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

The handler lives in `error.controller.ts`. Express recognizes it as an error handler because it takes four parameters. For every error it:

1. copies the error and, depending on its Prisma error `code`, replaces it with a readable `AppError`;
2. converts JWT errors into 401 `AppError`s;
3. sends the response, in a format that depends on the environment.

```ts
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

  if (
    configController.nodeEnv === 'production' ||
    configController.nodeEnv === 'e2e'
  ) {
    sendErrorProd(error, res)
  } else {
    sendErrorDev(err, res)
  }
}
```

### Development vs Production

| `NODE_ENV`                  | Behavior                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------- |
| `production` and `e2e`      | `sendErrorProd`: responds with the translated error                                                     |
| anything else (development) | `sendErrorDev`: responds with `status`, `error` (the full original error object), `message` and `stack` |

The translation step runs in every environment, but the development response is built from the original `err`, so the raw error is what you see while developing.

`sendErrorProd` distinguishes two kinds of errors:

- **Operational errors** (`isOperational === true`): the client receives `status` and the error's own `message`.
- **Programming or unknown errors**: the error is logged on the server and the client only receives a generic `500` response (`"ثمة خطأ وقع"`). Internal details never leave the server.

### Database Errors

Database errors come from Prisma (`PrismaClientKnownRequestError`) and are identified by their `code`. The translation helpers live in the Prisma adapter, in `src/adapters/prisma/error/`, and each one returns an `AppError` with an Arabic message.

| Prisma code      | Helper (file in `adapters/prisma/error/`)                       | Status | Meaning                                               |
| ---------------- | --------------------------------------------------------------- | ------ | ----------------------------------------------------- |
| `P2000`          | `handlePrismaLongEntryError` (`handleLongEntry.error.ts`)       | 400    | A value is too long for its column                    |
| `P2001`          | `handleWhereConditionNotFoundError` (`handleNotFound.error.ts`) | 404    | The record searched for in the `where` does not exist |
| `P2002`          | `handlePrismaDuplicateError` (`handleDuplicate.error.ts`)       | 400    | A unique constraint failed                            |
| `P2003`          | `handleForeignKeyConstraintError` (`handleForeignKey.error.ts`) | 409    | A foreign key constraint failed                       |
| `P2004`          | inline                                                          | 500    | A database constraint failed; generic message         |
| `P2005`, `P2006` | `handleInvalidValueError` (`handleInvalidValue.error.ts`)       | 400    | A value is not valid for its field                    |
| `P2007`          | inline                                                          | 400    | Data validation error                                 |

Any other Prisma code is not translated yet: in production it becomes the generic 500 response and is logged. The codes `P2021` to `P2037` will be added later.

Most helpers extract the details they need (a column, a model, a constraint name) from `err.meta` or from the Prisma message with a regular expression (through `matchRexegError`), and fall back to a generic Arabic message when nothing matches.

#### Unique constraints (`P2002`)

`handlePrismaDuplicateError` maps the name of the violated unique constraint to a specific message, for example `users_email_unique` gives the "email already in use" message. Constraints without an entry get the generic "duplicate entry" message.

```ts
switch (constraint) {
  case 'users_email_unique':
    return new AppError(
      'البريد الإلكتروني مستعمل بالفعل. يرجى استعمال بريد إلكتروني آخر',
      400
    )
  case 'roles_name_unique':
    return new AppError('لا يمكن إضافة دور مكرر.', 400)
  // ... one case per unique constraint
  default:
    return new AppError('إدخال مكرر. يرجى استعمال قيمة أخرى', 400)
}
```

As soon as you add a new unique key, add its own error message here.

#### Foreign keys (`P2003`)

`handleForeignKeyConstraintError` expects every foreign key constraint to be named `fk_column_reference_table`. When the name follows that format, the message names the column and the referencing table; otherwise the generic message is used. Both Prisma wordings (`on the field` and, with a driver adapter, `on the constraint`) are read.

`fk_categoryId_category_categoryManga` has its own message: the key is `ON DELETE RESTRICT`, so it is raised when a category that is bound to a manga is deleted. `CategoryService.deleteById` checks this first and answers 409 with the number of bound manga.

```ts
// each foreign key constraint must be named in the format: fk_column_reference_table
const [fk, column, reference] = constraint.split('_')

if (fk === 'fk' && column && reference) {
  return new AppError(
    `لا يمكن حذف السجل: ${column} في ${reference} مرجع لسجل آخر`,
    409
  )
}
```

#### Invalid values (`P2005`, `P2006`)

`handleInvalidValueError(err, code)` reads the offending value and the field name from the Prisma message (`extractInvalidValueError`) and reports them to the client.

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

- **The database translation is Prisma-specific.** The switch in the global handler matches Prisma codes (`P2xxx`), so errors from the TypeORM adapter are not translated. The helpers live in the Prisma adapter, but the handler in the core still imports them directly. This conflicts with the goal of keeping the application independent of the ORM (see [Architecture](./architecture.md)); the planned direction is for each adapter to provide its own error translator.
- **Only part of the Prisma codes are handled.** `P2008` to `P2020` and `P2021` to `P2037` are not translated yet.
- **The development response uses the original error.** The translated error is only sent in production and `e2e`.
- **Only `AppError` is treated as safe.** Any other error that reaches the handler in production becomes a generic 500, even when it carries its own status code.

## Summary

- Throw `AppError` for expected problems; use 4xx for client mistakes.
- Wrap async handlers with `catchAsync` so rejections reach the handler.
- Register the 404 middleware after the routes and the global error handler last.
- In production and `e2e` only operational errors expose their message; everything else becomes a generic 500.
- Prisma errors `P2000` to `P2007` are translated by helpers in `adapters/prisma/error/`; add a message for each new unique constraint.
