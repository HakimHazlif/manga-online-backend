import { Request } from 'express'
import { UserType } from './user.types'
import { InsertBody } from './filter.type'

type SanitizedBody = Record<string, unknown>

export default interface RequestHttp extends Request {
  user?: UserType
  sanitizedBody?: InsertBody
  filtersClause?: string
  filtingVlaues?: (string | number)[] | unknown[]
  fieldsQuery?: string
  valuesQuery?: (string | number)[] | unknown[]
}
