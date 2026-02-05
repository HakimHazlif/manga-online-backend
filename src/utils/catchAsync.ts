import { NextFunction, Response } from 'express'
import HttpRequest from '../common/interfaces/HttpRequest'

export default (
    fn: (req: HttpRequest, res: Response, next: NextFunction) => Promise<void>
  ) =>
  (req: HttpRequest, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next)
