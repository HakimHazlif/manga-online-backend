export const operators = {
  eq: '=',
  ne: '!=',
  lt: '<',
  lte: '<=',
  gt: '>',
  gte: '>=',
  contains: 'LIKE',
  in: 'IN'
}

export const operatorsMap = new Map(Object.entries(operators))
