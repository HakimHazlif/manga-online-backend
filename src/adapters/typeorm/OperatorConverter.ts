import {
  ArrayContainedBy,
  ArrayContains,
  ArrayOverlap,
  Between,
  ILike,
  In,
  IsNull,
  LessThan,
  LessThanOrEqual,
  Like,
  MoreThan,
  MoreThanOrEqual,
  Not
} from 'typeorm'
import { IOperatorConverter } from '../../core/ports/IOperatorConverter'
import { operatorValues } from '../../core/constants/Operators'
import { Operator } from '../../core/constants/Operator.enum'

export class OperatorConverter implements IOperatorConverter {
  convert(operator: Operator, value: any): any {
    switch (operator) {
      case Operator.EQUALS:
        return value

      case Operator.NOT_EQUALS:
        return Not(value)

      case Operator.GREATER_THAN:
        return MoreThan(value)

      case Operator.GREATER_THAN_OR_EQUAL:
        return MoreThanOrEqual(value)

      case Operator.LESS_THAN:
        return LessThan(value)

      case Operator.LESS_THAN_OR_EQUAL:
        return LessThanOrEqual(value)

      case Operator.LIKE:
        return Like(value)

      case Operator.ILIKE:
        return ILike(value)

      case Operator.IN:
        return In(value)

      case Operator.NOT_IN:
        return Not(In(value))

      case Operator.IS_NULL:
        return IsNull()

      case Operator.IS_NOT_NULL:
        return Not(IsNull())

      case Operator.BETWEEN:
        return Between(value[0], value[1])

      case Operator.NOT_BETWEEN:
        return Not(Between(value[0], value[1]))

      case Operator.ARRAY_CONTAINS:
        return ArrayContains(value)

      case Operator.ARRAY_CONTAINED_BY:
        return ArrayContainedBy(value)

      case Operator.ARRAY_OVERLAP:
        return ArrayOverlap(value)

      default:
        throw new Error(`Unsupported operator: ${operator}`)
    }
  }

  hasOperators(obj: any): boolean {
    if (typeof obj !== 'object' || obj === null) {
      return false
    }

    return Object.keys(obj).some((key) => operatorValues.includes(key))
  }

  convertObject(obj: any): any {
    if (!this.hasOperators(obj)) {
      return obj
    }

    for (const [key, value] of Object.entries(obj)) {
      if (operatorValues.includes(key as Operator)) {
        return this.convert(key as Operator, value)
      }
    }

    return obj
  }

  convertDeepPartial<T>(data: any): any {
    if (data === null || data === undefined) {
      return data
    }

    if (Array.isArray(data)) {
      return data.map((item) => this.convertDeepPartial(item))
    }

    if (data instanceof Date) {
      return data
    }

    if (typeof data !== 'object') {
      return data
    }

    if (this.hasOperators(data)) {
      return this.convertObject(data)
    }

    const result: any = {}

    for (const [key, value] of Object.entries(data)) {
      result[key] = this.convertDeepPartial(value)
    }

    return result
  }
}
