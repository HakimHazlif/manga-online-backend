import { Request } from 'express'

export default interface RequestHttp extends Request {
  fieldsQuery?: string
  valuesQuery?: (string | number)[] | unknown[]
}
