import { Response } from 'express'
import { CustomResponse } from './CustomResponse'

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
