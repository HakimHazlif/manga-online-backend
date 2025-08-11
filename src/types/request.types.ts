import { Request } from 'express'
import { UserType } from './user.types'
import { RequestBody } from './filter.type'
import { UserResponseDto } from '../dtos/user/user-response.dto'

type SanitizedBody = Record<string, unknown>

export default interface RequestHttp extends Request {
  user?: UserResponseDto
  sanitizedBody?: RequestBody
  filtersClause?: string
  filtingVlaues?: (string | number)[] | unknown[]
  fieldsQuery?: string
  valuesQuery?: (string | number)[] | unknown[]
}
