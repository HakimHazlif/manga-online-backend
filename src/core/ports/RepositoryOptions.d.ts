import { Primitive } from '../../adapters/prisma/prisma.args'
import { OperatorValue } from '../constants/OperatorValue.type'
import { ObjectLiteral } from './Objectliteral'

export type WhereFieldValue<T> =
  Primitive | OperatorValue | WhereCondition<T> | WhereCondition<T>[]

export type WhereCondition<T> = {
  [K in keyof T]?: WhereFieldValue<T[K]> | OperatorValue
} & {
  id?: WhereFieldValue<T>
  AND?: (OperatorValue | WhereFieldValue<T>)[]
  OR?: (OperatorValue | WhereFieldValue<T>)[]
}

type Unwrap<T> =
  NonNullable<T> extends (infer U)[] ? NonNullable<U> : NonNullable<T>

export type SelectValue<T> =
  NonNullable<T> extends Date
    ? boolean
    : Unwrap<T> extends object
      ? boolean | SelectConfig<Unwrap<T>>
      : boolean

export type SelectConfig<T> = {
  [K in keyof T]?: SelectValue<T[K]>
}

export type IncludeConfig<TEntity> = {
  [K in keyof TEntity]?: Unwrap<TEntity[K]> extends Date
    ? boolean
    : Unwrap<TEntity[K]> extends object
      ? | boolean
        | {
            where?: WhereCondition<Unwrap<TEntity[K]>>
            select?: SelectConfig<Unwrap<TEntity[K]>>
            include?: IncludeConfig<Unwrap<TEntity[K]>>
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
  include?: IncludeConfig<T>
  orderBy?: OrderConfig<T>
  skip?: number
  take?: number
}

export type FindOneOptions<T> = Omit<
  FindOptions<T>,
  'skip' | 'take' | 'orderBy'
>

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
  find: FindOptions<T>
  update: Partial<T>
}
