import { Request } from 'express'
import { RequestBody } from '../../types/filter'
import { UserResponseDto } from '../../features/user/dto/user-response.dto'
import { IUser } from '../../features/user/user.interface'

export default interface HttpRequest extends Request {
  user?: IUser
  relations?: string[]
  ipAddress?: string
  sanitizedBody?: RequestBody
  file?: Express.Multer.File
}
