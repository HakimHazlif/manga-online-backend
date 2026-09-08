import { OrderConfig, SelectConfig, WhereCondition } from './RepositoryOptions'

export interface AggregateConfig {
  [field: string]: boolean
}

export interface AggregateOptions {
  by: string[]
  where?: WhereCondition | WherCondition[]
  orderBy?: OrderConfig
  skip?: number
  take?: number
  count?: AggregateConfig
  average?: AggregateConfig
  sum?: AggregateConfig
  min?: AggregateConfig
  max?: AggregateConfig
}
