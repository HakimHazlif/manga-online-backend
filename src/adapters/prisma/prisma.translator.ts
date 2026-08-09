/**
 * PrismaTranslator
 * -----------------
 * Mirrors the role `Op` plays for raw SQL generation (see query-params.md):
 * it takes the generic operator shapes already produced by `QueriesFilter`
 * (e.g. `{ gt: '19' }`, `{ ne: 'Node.js' }`, `{ in: ['19','20'] }`, or an
 * array of such objects for a single field) and converts them into the
 * shape Prisma's `where` clause expects.
 *
 * Scope: field-level operator translation ONLY.
 * AND/OR nesting, select/relations/orderBy/skip/take are handled by the
 * PrismaConverter (next layer up), which calls this class per field.
 *
 * ASSUMPTION: Target datasource provider is PostgreSQL.
 * `ilike` therefore always emits `mode: 'insensitive'` unconditionally —
 * Prisma's Postgres connector supports this natively. If the ORM adapter
 * is ever pointed at a provider without case-insensitive filter support
 * (e.g. SQLite, MySQL), this translator will need a provider-aware branch.
 * Not handled yet: `between`, `isNull` — no operator keys emit these
 * currently, by agreement, and can be added later if QueriesFilter grows
 * to support them.
 */

export type GenericOperatorKey =
  | 'eq'
  | 'ne'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'like'
  | 'ilike'
  | 'in'
  | 'notIn'

export type OperatorValue = Partial<Record<GenericOperatorKey, any>>

export type FieldValue =
  | string
  | number
  | boolean
  | Date
  | null
  | undefined
  | OperatorValue
  | OperatorValue[]

const KNOWN_OPERATORS: readonly GenericOperatorKey[] = [
  'eq',
  'ne',
  'gt',
  'gte',
  'lt',
  'lte',
  'like',
  'ilike',
  'in',
  'notIn'
]

export class PrismaTranslator {
  /**
   * Entry point. Converts a single field's value (as produced by
   * QueriesFilter.giveWhere) into a Prisma-ready filter value.
   *
   * Examples:
   *   translateFieldValue('Node.js')            -> 'Node.js'
   *   translateFieldValue({ ne: 'Node.js' })     -> { not: 'Node.js' }
   *   translateFieldValue({ in: ['1','2'] })     -> { in: ['1','2'] }
   *   translateFieldValue([{gt:'19'},{lt:'25'}]) -> { gt: '19', lt: '25' }
   */
  translateFieldValue(value: FieldValue): unknown {
    if (value === null || value === undefined) return value

    if (Array.isArray(value)) {
      return this.mergeOperatorObjects(value)
    }

    if (this.isOperatorObject(value)) {
      return this.simplify(this.translateOperatorObject(value))
    }

    // Plain scalar (implicit `eq`) — pass through as-is.
    return value
  }

  /**
   * Merges multiple operator objects for the same field into a single
   * Prisma filter object. Prisma natively supports combining operators
   * on one field (e.g. { gt: 19, lt: 25 }), so this is a straight merge —
   * no AND wrapping needed at this level.
   */
  private mergeOperatorObjects(values: OperatorValue[]): Record<string, any> {
    return values.reduce<Record<string, any>>((acc, curr) => {
      return { ...acc, ...this.translateOperatorObject(curr) }
    }, {})
  }

  private translateOperatorObject(obj: OperatorValue): Record<string, any> {
    const result: Record<string, any> = {}

    for (const [operator, val] of Object.entries(obj)) {
      switch (operator as GenericOperatorKey) {
        case 'eq':
          result.equals = val
          break
        case 'ne':
          result.not = val
          break
        case 'like':
          result.contains = val
          break
        case 'ilike':
          // NOTE: `mode: 'insensitive'` is only supported by Prisma's
          // Postgres and MongoDB connectors. On MySQL/SQLite this key is
          // ignored — collation must handle case-insensitivity instead.
          result.contains = val
          result.mode = 'insensitive'
          break
        case 'gt':
        case 'gte':
        case 'lt':
        case 'lte':
        case 'in':
        case 'notIn':
          result[operator] = val
          break
        default:
          // Defensive fallback: don't silently drop unrecognized operators,
          // pass them through so validation upstream can catch misuse.
          result[operator] = val
      }
    }

    return result
  }

  /** Collapses `{ equals: x }` down to plain `x` for cleaner queries. */
  private simplify(translated: Record<string, any>): unknown {
    const keys = Object.keys(translated)
    if (keys.length === 1 && keys[0] === 'equals') {
      return translated.equals
    }
    return translated
  }

  private isOperatorObject(value: unknown): value is OperatorValue {
    if (typeof value !== 'object' || value === null || value instanceof Date) {
      return false
    }
    const keys = Object.keys(value)
    return (
      keys.length > 0 &&
      keys.every((k) => KNOWN_OPERATORS.includes(k as GenericOperatorKey))
    )
  }
}
