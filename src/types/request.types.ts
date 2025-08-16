import { Request } from 'express'
import { RequestBody } from './filter.type'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import QueryString from 'qs'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'

export default interface RequestHttp extends Request {
  user?: UserResponseDto
  sanitizedBody?: RequestBody
  filterQueries?:
    | Record<string, string>
    | {
        [key: string]:
          | string
          | QueryString.ParsedQs
          | (string | QueryString.ParsedQs)[]
          | undefined
      }
  pagination?: PaginationParams
  sortation?: SortationParams
  filtersClause?: string
  filtingVlaues?: (string | number)[] | unknown[]
  fieldsQuery?: string
  valuesQuery?: (string | number)[] | unknown[]
}
