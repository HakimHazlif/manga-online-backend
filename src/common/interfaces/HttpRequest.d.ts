import { Request } from 'express'
import { RequestBody } from '../../types/filter'
import { UserResponseDto } from '../../features/user/dto/user-response.dto'

export default interface HttpRequest extends Request {
  user?: UserResponseDto
  relations?: string[]
  ipAddress?: string
  sanitizedBody?: RequestBody
  file?: Express.Multer.File
}
