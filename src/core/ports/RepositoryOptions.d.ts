import { Primitive } from '../../adapters/prisma/prisma.args'
import { OperatorValue } from '../constants/OperatorValue.type'
import { ObjectLiteral } from './Objectliteral'

export type WhereFieldValue<T> =
  Primitive | OperatorValue | WhereCondition<T> | WhereCondition<T>[]

export type WhereCondition<T> = {
  [K in keyof T]?: WhereFieldValue<T[K]> | OperatorValue
} & {
  AND?: (OperatorValue | WhereFieldValue<T>)[]
  OR?: (OperatorValue | WhereFieldValue<T>)[]
}

type SelectValue<T> =
  NonNullable<T> extends Date
    ? boolean
    : NonNullable<T> extends object
      ? boolean | SelectConfig<NonNullable<T>>
      : boolean

export type SelectConfig<T> = {
  [K in keyof T]?: SelectValue<T[K]>
}

export type RelationConfig<TEntity> = {
  [K in keyof TEntity]?: Unwrap<TEntity[K]> extends Date
    ? boolean
    : Unwrap<TEntity[K]> extends object
      ? | boolean
        | {
            where?: WhereCondition<Unwrap<TEntity[K]>>
            select?: SelectConfig<Unwrap<TEntity[K]>>
            relations?: RelationConfig<Unwrap<TEntity[K]>>
            orderBy?: OrderConfig<Unwrap<TEntity[K]>>
          }
      : boolean
}

export type OrderConfig<T> = {
  [K in keyof T]?: 'ASC' | 'DESC'
}

export interface FindOptions<T> {
  where?: WhereCondition<T> | WhereCondition<T>[]
  select?: SelectConfig<T>
  relations?: RelationConfig<T>
  orderBy?: OrderConfig<T>
  skip?: number
  take?: number
}

export type CreateOptions<TEntity> =
  | {
      data: Partial<TEntity>
    }
  | {
      data: Partial<TEntity>[]
    }

export interface UpdateOptions<T> {
  where: WhereCondition<T> | WhereCondition<T>[]
  data: Partial<T>
}

export interface FindAndUpdateOptions<T> {
  findOptions: FindOptions<T>
  data: Partial<T>
}
