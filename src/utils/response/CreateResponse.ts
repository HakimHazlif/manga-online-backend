import { Response } from 'express'
import { CustomResponse } from './CustomResponse'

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
