import { FindParams } from '../common/filter.params'
import { Op } from '../core/constants/Operators'
import { WhereCondition } from '../core/ports/RepositoryOptions'
import AppError from './error/AppError'

export interface RangeConfig<P, E> {
  /** The entity field that is filtered, e.g. 'views' */
  main: keyof E & string
  /** The query param that holds the lower bound, e.g. 'viewsMin' */
  greatThan: keyof P & string
  /** The query param that holds the upper bound, e.g. 'viewsMax' */
  lessThan: keyof P & string
  /** true: `>=` and `<=`. false (default): `>` and `<` */
  inclusive?: boolean
}

type Bound = number | Date

const isSet = (value: unknown): value is Bound =>
  value !== undefined && value !== null

export function addRange<P extends object, E>(
  params: P,
  where: WhereCondition<E>,
  { main, lessThan, greatThan, inclusive = false }: RangeConfig<P, E>
): void {
  const low = params[greatThan] as unknown
  const high = params[lessThan] as unknown

  // They are not columns: they must never reach the repository
  delete (where as Record<string, unknown>)[greatThan]
  delete (where as Record<string, unknown>)[lessThan]

  const hasLow = isSet(low)
  const hasHigh = isSet(high)

  if (hasLow && hasHigh && Number(low) > Number(high))
    throw new AppError('الحد الأدنى يجب ألا يكون أكبر من الحد الأقصى', 400)

  const gt = inclusive ? Op.graetThanOrEqual : Op.greatThan
  const lt = inclusive ? Op.lessThanOrEqual : Op.lessThan

  const conditions: WhereCondition<E>[] = []
  if (hasLow) conditions.push({ [main]: gt(low) } as WhereCondition<E>)
  if (hasHigh) conditions.push({ [main]: lt(high) } as WhereCondition<E>)

  where.AND = [
    ...((where.AND as WhereCondition<E>[] | undefined) ?? []),
    ...conditions
  ]
}

export const buildWhere = <
  T extends FindParams,
  E extends { createdAt: Date; updatedAt: Date }
>(
  params: T,
  transform?: (params: T, where: WhereCondition<E>) => WhereCondition<E>
): WhereCondition<E> => {
  const where = { ...params } as unknown as WhereCondition<E>

  addRange<FindParams, E>(params, where, {
    main: 'createdAt',
    greatThan: 'createdAfter',
    lessThan: 'createdBefore'
  })
  addRange<FindParams, E>(params, where, {
    main: 'updatedAt',
    greatThan: 'updatedAfter',
    lessThan: 'updatedBefore'
  })

  return transform ? transform(params, where) : where
}
