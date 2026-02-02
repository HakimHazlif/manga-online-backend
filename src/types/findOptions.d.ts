import { ObjectLiteral } from './objectliteral'

export interface WhereCondition {
  [field: string]: any | WherCondition | WherCondition[]
}

export interface SelectConfig {
  [field: string]: boolean | SelectConfig
}

export interface RelationConfig {
  [field: string]:
    | boolean
    | {
        where?: WhereCondition
        select?: SelectConfig
        relations?: RelationConfig
        orderBy?: OrderConfig
      }
}

export interface OrderConfig {
  [field: string]: 'ASC' | 'DESC'
}

export interface FindOptions {
  where?: WherCondition | WherCondition[]
  select?: SelectConfig
  relations?: RelationConfig
  orderBy?: OrderConfig
  skip?: number
  take?: number
}
