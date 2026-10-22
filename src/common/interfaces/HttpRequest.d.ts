import { Request, RequestParamHandler } from 'express'
import { RequestBody } from '../../types/filter'
import { UserResponseDto } from '../../features/user/dto/user-response.dto'
import { IUser } from '../../features/user/user.interface'
import { LiteralObject } from '../../core/ports/args'
import { IPermission } from '../../features/permission/permission.interface'

export default interface HttpRequest extends Request {
  user?: IUser
  permissions?: IPermission[]
  ipAddress?: string
  sanitizedBody?: RequestBody
  file?: Express.Multer.File
  cache?: boolean
  params: { [key: string]: string; [key: number]: string } // Override the params type. I don't know why it suddenly become { [key: string]: string | string[] }, therefor it start breaking my code.
  // For this application, Route parameters are always expected to be strings. if there is any potential to be arrays, then I must remove this overriding and start refactoring the code.
}
