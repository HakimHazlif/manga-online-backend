import { Operator } from './Operator.enum'

export type OperatorValue = {
  [K in Operator]?: any
}
