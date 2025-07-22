import { NextFunction, Response } from 'express'
import RequestHttp from '../types/request.types'

export default (
    fn: (req: RequestHttp, res: Response, next: NextFunction) => Promise<void>
  ) =>
  (req: RequestHttp, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next)
