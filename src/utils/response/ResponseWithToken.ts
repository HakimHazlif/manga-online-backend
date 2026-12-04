import { Response } from 'express'
import { CustomResponse } from './CustomResponse'
import { configController } from '../../config/instances'

// DOTO: remove this class before production, because it is not safe to send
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
