export type Value = string | number

export enum Operator {
  eq = 'eq',
  ne = 'ne',
  gt = 'gt',
  lt = 'lt',
  gte = 'gte',
  lte = 'lte',
  contains = 'contains',
  in = 'in'
}

export type Filter = {
  [feild: string]:
    | Value
    | {
        [key in keyof typeof Operator]?: key extends 'in' ? Value[] : Value
      }
}

export type RequestBody = {
  [field: string]: Value
}

// export const Filters
// export type Filter = SingleFilter
