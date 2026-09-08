import { PrismaCreateArgs } from '../../adapters/prisma/prisma.methodArgs'
import { TEntity } from './BaseRepository'
import { ObjectLiteral } from './Objectliteral'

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

export interface CreateOptions<TEntity> {
  data: Partial<TEntity> | Partial<TEntity>[]
}

export interface UpdateOptions {
  where: WhereCondition | WhereCondition[]
  data: Partial<TEntity>
}

export interface FindAndUpdateOptions {
  findOptions: FindOptions
  data: Partial<TEntity>
}
