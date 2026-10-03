# Response Handling

## Table of Contents

- [Overview](#overview)
- [The `CustomResponse` Contract](#the-customresponse-contract)
- [Response Classes](#response-classes)
  - [`OkResponse`](#okresponse)
  - [`OkResponseWithMetadata`](#okresponsewithmetadata)
  - [`CreatedResponse`](#createdresponse)
  - [`AcceptedResponse`](#acceptedresponse)
  - [`ResponseWithToken`](#responsewithtoken)
- [Creating a New Response Class](#creating-a-new-response-class)
- [Summary](#summary)

## Overview

Controllers never call `res.status(...).json(...)` directly. Instead they create a **response class**, which builds the JSON body and sets the HTTP status code. This keeps every successful response in the same shape:

```json
{
  "status": "success",
  "data": {},
  "message": "optional"
}
```

Error responses use `"status": "fail"` or `"status": "error"` and are produced by the global error handler; see [Error Handling](./error-handling.md).

```ts
new OkResponse(res, item).send()
```

## The `CustomResponse` Contract

Every response class implements one interface with a single method:

```ts
export interface CustomResponse {
  send(): void
}
```

The classes receive the Express `Response` in their constructor and write to it when `send()` is called.

## Response Classes

| Class                    | HTTP status | Used for                                                       |
| ------------------------ | ----------- | -------------------------------------------------------------- |
| `OkResponse`             | 200         | A single result (read, update)                                 |
| `OkResponseWithMetadata` | 200         | A paginated list, with pagination metadata                     |
| `CreatedResponse`        | 201         | A resource was created                                         |
| `AcceptedResponse`       | 202         | A request was accepted but is not finished yet                 |
| `ResponseWithToken`      | custom      | Authentication responses that return tokens (development only) |

### `OkResponse`

```ts
export class OkResponse implements CustomResponse {
  constructor(
    private readonly res: Response,
    private readonly data?: any,
    private readonly message?: string
  ) {}

  send(): void {
    this.res.status(200).json({
      status: 'success',
      message: this.message,
      data: this.data
    })
  }
}
```

```ts
new OkResponse(res, item).send()
new OkResponse(res, undefined, 'Password updated').send()
```

`data` and `message` are optional; a property that is `undefined` is omitted from the JSON.

### `OkResponseWithMetadata`

Used by `BaseController.findAll`. It wraps a page of results and adds the pagination metadata that clients need to build a pager.

```ts
export class OkResponseWithMetadata implements CustomResponse {
  private readonly offset: number
  private readonly limit: number
  private readonly total: number | undefined
  constructor(
    private readonly res: Response,
    private readonly data: any[],
    offset: number = 0,
    limit: number = 20,
    total: number | undefined = undefined
  ) {
    this.offset = offset
    this.limit = limit
    this.total = total
  }

  send(): void {
    this.res.status(200).json({
      status: 'success',
      data: this.data,
      metadata: {
        page: this.offset === 0 ? 1 : this.offset / this.limit + 1,
        resultsNumber: this.data?.length ?? 0,
        pages:
          this.limit > 0 && this.total ? Math.ceil(this.total / this.limit) : 0,
        total: this.total
      }
    })
  }
}
```

```ts
const [results, total] = await this.service.findAll(
  filters,
  pagination,
  sorting
)

new OkResponseWithMetadata(
  res,
  results,
  pagination.offset,
  pagination.limit,
  total
).send()
```

The metadata is calculated from the arguments:

| Field           | Calculation                                              |
| --------------- | -------------------------------------------------------- |
| `page`          | `1` when `offset` is `0`, otherwise `offset / limit + 1` |
| `resultsNumber` | The number of items in `data`                            |
| `pages`         | `ceil(total / limit)`, or `0` when `total` is empty      |
| `total`         | The total number of matching rows                        |

Example for `?page=2&limit=10` with 35 matching rows:

```json
{
  "status": "success",
  "data": [{ "id": "..." }],
  "metadata": {
    "page": 2,
    "resultsNumber": 10,
    "pages": 4,
    "total": 35
  }
}
```

The client sends `page`; the pagination middleware converts it to `offset` (see [Query Parameters](./query-params.md)), and this class converts it back to `page`.

### `CreatedResponse`

```ts
export class CreatedResponse implements CustomResponse {
  constructor(
    private readonly res: Response,
    private readonly data: any
  ) {}

  send(): void {
    this.res.status(201).json({
      status: 'success',
      data: this.data
    })
  }
}
```

`BaseController.create` uses it to return the newly created entity.

### `AcceptedResponse`

```ts
export class AcceptedResponse implements CustomResponse {
  constructor(
    private readonly res: Response,
    private readonly data: any,
    private readonly message?: string
  ) {}

  send(): void {
    this.res.status(202).json({
      status: 'success',
      data: this.data,
      message: this.message
    })
  }
}
```

Use it when work continues after the response is sent (for example a background job).

### `ResponseWithToken`

Used by authentication handlers. It sends the tokens in the body **only when `NODE_ENV` is `development`**; in every other environment the token fields are left out of the response.

```ts
// TODO: remove this class before production, because it is not safe to send
export class ResponseWithToken implements CustomResponse {
  constructor(
    private readonly res: Response,
    private readonly codeStatus: number,
    private readonly data?: any,
    private readonly accessToken?: string,
    private readonly refreshToken?: string,
    private readonly message?: string
  ) {}

  send(): void {
    this.res.status(this.codeStatus).json({
      status: 'success',
      message: this.message,
      data: this.data,
      accessToken:
        configController.nodeEnv === 'development'
          ? this.accessToken
          : undefined,
      refreshToken:
        configController.nodeEnv === 'development'
          ? this.refreshToken
          : undefined
    })
  }
}
```

It exists to make testing authentication easier. Do not rely on tokens in the response body outside development.

## Creating a New Response Class

1. Implement `CustomResponse`.
2. Take the Express `Response` as the first constructor argument.
3. Set the status code and the JSON body in `send()`, and keep `status: 'success'` in the body.

```ts
export class NoContentWithMessageResponse implements CustomResponse {
  constructor(
    private readonly res: Response,
    private readonly message: string
  ) {}

  send(): void {
    this.res.status(200).json({ status: 'success', message: this.message })
  }
}
```

## Summary

- Controllers build responses with classes and call `send()`; they never write JSON by hand.
- Every response has a `status` field: `success` here, `fail` or `error` for errors.
- `OkResponseWithMetadata` adds `page`, `resultsNumber`, `pages` and `total` to list responses.
- `ResponseWithToken` is a development helper only.
