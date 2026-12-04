import { OrderConfig, SelectConfig, WhereCondition } from './RepositoryOptions'

export type AggregateConfig<T> = {
  [K in keyof T]?: boolean | { AS: string }
}

export interface AggregateOptions<T> {
  groupBy?: string[]
  where?: WhereCondition<T> | WhereCondition<T>[]
  orderBy?: OrderConfig<T>
  skip?: number
  take?: number
  count?: AggregateConfig<T>
  avg?: AggregateConfig<T>
  sum?: AggregateConfig<T>
  min?: AggregateConfig<T>
  max?: AggregateConfig<T>
}
