import { Request } from 'express'
import { UserType } from './user.types'
import { RequestBody } from './filter.type'

type SanitizedBody = Record<string, unknown>

export default interface RequestHttp extends Request {
  user?: UserType
  sanitizedBody?: RequestBody
  filtersClause?: string
  filtingVlaues?: (string | number)[] | unknown[]
  fieldsQuery?: string
  valuesQuery?: (string | number)[] | unknown[]
}
