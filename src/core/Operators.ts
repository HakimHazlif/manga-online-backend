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

export const operatorValues: string[] = Object.values(Operator)
