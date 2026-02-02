export enum Operator {
  EQUALS = 'eq',
  NOT_EQUALS = 'ne',
  GREATER_THAN = 'gt',
  GREATER_THAN_OR_EQUAL = 'gte',
  LESS_THAN = 'lt',
  LESS_THAN_OR_EQUAL = 'lte',
  LIKE = 'like',
  ILIKE = 'ilike', // case-insensitive like
  IN = 'in',
  NOT_IN = 'notIn',
  IS_NULL = 'isNull',
  IS_NOT_NULL = 'isNotNull',
  BETWEEN = 'between',
  NOT_BETWEEN = 'notBetween',
  ARRAY_CONTAINS = 'arrayContains',
  ARRAY_CONTAINED_BY = 'arrayContainedBy',
  ARRAY_OVERLAP = 'arrayOverlap'
}

export type OperatorValue = {
  [K in Operator]?: any
}

export const Op = {
  equal: (value: any): OperatorValue => ({ [Operator.EQUALS]: value }),
  not: (value: any): OperatorValue => ({ [Operator.NOT_EQUALS]: value }),
  greatThan: (value: any): OperatorValue => ({
    [Operator.GREATER_THAN]: value
  }),
  graetThanOrEqual: (value: any): OperatorValue => ({
    [Operator.GREATER_THAN_OR_EQUAL]: value
  }),
  lessThan: (value: any): OperatorValue => ({ [Operator.LESS_THAN]: value }),
  lessThanOrEqual: (value: any): OperatorValue => ({
    [Operator.LESS_THAN_OR_EQUAL]: value
  }),
  like: (pattern: string): OperatorValue => ({ [Operator.LIKE]: pattern }),
  ilike: (pattern: string): OperatorValue => ({ [Operator.ILIKE]: pattern }),
  in: (values: any[]): OperatorValue => ({ [Operator.IN]: values }),
  notIn: (values: any[]): OperatorValue => ({ [Operator.NOT_IN]: values }),
  isNull: (): OperatorValue => ({ [Operator.IS_NULL]: true }),
  isNotNull: (): OperatorValue => ({ [Operator.IS_NOT_NULL]: true }),
  between: (min: any, max: any): OperatorValue => ({
    [Operator.BETWEEN]: [min, max]
  }),
  notBetween: (min: any, max: any): OperatorValue => ({
    [Operator.NOT_BETWEEN]: [min, max]
  }),
  arrayContains: (values: any[]): OperatorValue => ({
    [Operator.ARRAY_CONTAINS]: values
  }),
  arrayContainedBy: (values: any[]): OperatorValue => ({
    [Operator.ARRAY_CONTAINED_BY]: values
  }),
  arrayOverlap: (values: any[]): OperatorValue => ({
    [Operator.ARRAY_OVERLAP]: values
  })
}

export const operatorValues: string[] = Object.values(Operator)

export const supportedOperators: Operator[] = [
  Operator.EQUALS,
  Operator.NOT_EQUALS,
  Operator.GREATER_THAN,
  Operator.GREATER_THAN_OR_EQUAL,
  Operator.LESS_THAN,
  Operator.LESS_THAN_OR_EQUAL,
  Operator.LIKE,
  Operator.ILIKE,
  Operator.IN,
  Operator.NOT_IN,
  Operator.IS_NULL,
  Operator.IS_NOT_NULL,
  Operator.BETWEEN,
  Operator.NOT_BETWEEN,
  Operator.ARRAY_CONTAINS,
  Operator.ARRAY_CONTAINED_BY,
  Operator.ARRAY_OVERLAP
]
