import { Response } from 'express'
import { CustomResponse } from './CustomResponse'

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
