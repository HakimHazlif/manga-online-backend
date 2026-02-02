import { Operator } from './Operators'

export interface IOperatorConverter {
  convert(operator: Operator, value: any): any

  hasOperators(obj: any): boolean
}
