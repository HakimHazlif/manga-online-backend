import { Request } from 'express'
import { RequestBody } from './filter.type'
import { UserResponseDto } from '../dtos/user/user-response.dto'

export default interface RequestHttp extends Request {
  user?: UserResponseDto
  sanitizedBody?: RequestBody
  filtersClause?: string
  filtingVlaues?: (string | number)[] | unknown[]
  fieldsQuery?: string
  valuesQuery?: (string | number)[] | unknown[]
}
