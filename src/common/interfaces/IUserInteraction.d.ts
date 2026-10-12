import { NextFunction, Response } from 'express'
import HttpRequest from './HttpRequest'

export type RequestHandler = (
  req: HttpRequest,
  res: Response,
  next: NextFunction
) => Promise<void>

export interface IUserInteraction {
  findOneOwn: RequestHandler
  findAllOwn: RequestHandler
  getCount: RequestHandler
  addToList: RequestHandler
  removeFromList: RequestHandler
}
