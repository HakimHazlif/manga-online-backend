import { Response } from 'express'
import { CustomResponse } from './CustomResponse'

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
