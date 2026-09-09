import { OrderConfig, SelectConfig, WhereCondition } from './RepositoryOptions'

export interface AggregateConfig {
  [field: string]: boolean | { AS: string }
}

export interface AggregateOptions {
  groupBy: string[]
  where?: WhereCondition | WhereCondition[]
  orderBy?: OrderConfig
  skip?: number
  take?: number
  count?: AggregateConfig
  avg?: AggregateConfig
  sum?: AggregateConfig
  min?: AggregateConfig
  max?: AggregateConfig
}

export const aggregateOperators: ('count' | 'avg' | 'sum' | 'max' | 'min')[] = [
  'count',
  'avg',
  'sum',
  'max',
  'min'
]
