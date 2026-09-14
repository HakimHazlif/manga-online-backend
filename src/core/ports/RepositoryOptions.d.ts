import { LiteralObject, Primitive } from '../../adapters/prisma/prisma.args'
import { PrismaCreateArgs } from '../../adapters/prisma/prisma.methodArgs'
import { OperatorValue } from '../constants/OperatorValue.type'
import { ObjectLiteral } from './Objectliteral'

export type WhereFieldValue<T> =
  | Primitive
  | OperatorValue
  | WhereCondition<T>
  | WhereCondition<T>[]
  | {
      AND: (OperatorValue | WhereCondition<T>)[]
    }
  | {
      OR: (OperatorValue | WhereCondition<T>)[]
    }

export type WhereCondition<T> = {
  [K in keyof T]?: WhereFieldValue<T[K]>
}

type SelectValue<T> =
  T extends Record<string, unknown> ? boolean | SelectConfig<T> : boolean

export type SelectConfig<T> = {
  [K in keyof T]?: SelectValue<T[K]>
}

export type RelationConfig<TEntity> = {
  [K in keyof TEntity]?: TEntity[K] extends Record<string, unknown>
    ?
        | boolean
        | {
            where?: WhereCondition<TEntity[K]>
            select?: SelectConfig<TEntity[K]>
            relations?: RelationConfig<TEntity[K]>
            orderBy?: OrderConfig<TEntity[K]>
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
  findOptions: FindOptions<T> & {
    where: WhereCondition<T> | WhereCondition<T>[]
  }
  data: Partial<T>
}
