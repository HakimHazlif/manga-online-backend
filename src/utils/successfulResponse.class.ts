import { Response } from 'express'
import { configController } from '../config/instances'
import { CustomResponse } from '../common/interfaces/CustomResponse'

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
