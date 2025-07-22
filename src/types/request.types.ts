import { Request } from 'express'
import { UserType } from './user.types'

export default interface RequestHttp extends Request {
  user?: UserType
  filtersClause?: string
  filtingVlaues?: (string | number)[] | unknown[]
  fieldsQuery?: string
  valuesQuery?: (string | number)[] | unknown[]
}
