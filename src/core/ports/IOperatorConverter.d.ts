import { Operator } from '../constants/Operators'

export interface IOperatorConverter {
  convert(operator: Operator, value: any): any

  hasOperators(obj: any): boolean

  convertObject(obj: any): any

  convertDeepPartial<T>(data: any): any
}
