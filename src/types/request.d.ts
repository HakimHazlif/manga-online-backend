import { Request } from 'express'
import { RequestBody } from './filter'
import { UserResponseDto } from '../dtos/user/user-response.dto'

export default interface RequestHttp extends Request {
  user?: UserResponseDto
  relations?: string[]
  ipAddress?: string
  sanitizedBody?: RequestBody
  file?: Express.Multer.File
}
