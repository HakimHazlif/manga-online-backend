import { PrismaTranslator, FieldValue } from './prisma.translator'
import {
  FindOptions,
  WhereCondition,
  SelectConfig,
  RelationConfig,
  OrderConfig
} from '../../core/ports/FindOptions'
import { ModelSelectorConfig } from './prisma.selectors'

/**
 * PrismaConverter
 * ----------------
 * Takes the ORM-agnostic `FindOptions` object (where/select/relations/
 * orderBy/skip/take, as produced by `FindOptionsBuilder` — see
 * find-options-builder.md) and converts it into the args object Prisma's
 * `findMany` / `findFirst` / `count` etc. expect.
 *
 * Field-level operator translation (`{ gt: '19' }` -> `{ gt: '19' }` in
 * Prisma's case, `{ ne: 'x' }` -> `{ not: 'x' }`, etc.) is delegated to
 * `PrismaTranslator`. This class is only responsible for STRUCTURE:
 * AND/OR nesting, select vs include, and orderBy/pagination shape.
 */

export interface PrismaFindArgs {
  where?: Record<string, any>
  select?: Record<string, any>
  include?: Record<string, any>
  orderBy?: Record<string, any> | Record<string, any>[]
  skip?: number
  take?: number
}

export interface RelationTransform {
  refine: (data: any) => any
}

type RelationEntryConfig = Exclude<RelationConfig[string], boolean>

export class PrismaConverter {
  private translator = new PrismaTranslator()

  convert(
    options: FindOptions,
    selectorConfig?: ModelSelectorConfig
  ): PrismaFindArgs {
    const args: PrismaFindArgs = {}

    console.log('options:', options)

    if (options.where) {
      args.where = this.convertWhere(options.where)
    }

    // Prisma cannot mix `select` and `include` at the same query level.
    // If both select and relations are provided, relations are folded
    // INTO select (as Prisma requires for relation fields under select).
    if (options.select && options.relations) {
      args.select = {
        ...this.convertSelect(options.select),
        ...this.convertRelations(options.relations, 'select', selectorConfig)
      }
    } else if (options.select) {
      args.select = this.convertSelect(options.select)
    } else if (options.relations) {
      args.include = this.convertRelations(
        options.relations,
        'include',
        selectorConfig
      )
    }

    if (options.orderBy) {
      args.orderBy = this.convertOrderBy(options.orderBy)
    }

    if (options.skip !== undefined) args.skip = options.skip
    if (options.take !== undefined) args.take = options.take

    return args
  }

  // ---------------- WHERE ----------------

  /**
   * Converts WhereCondition | WhereCondition[] into Prisma's where shape,
   * mirroring FindOptionsBuilder semantics (find-options-builder.md):
   *  - a plain object   -> AND between its fields (implicit)
   *  - an array         -> OR between its elements
   *  - explicit `AND` / `OR` keys -> nested logical grouping
   */
  convertWhere(where: WhereCondition | WhereCondition[]): Record<string, any> {
    if (Array.isArray(where)) {
      return { OR: where.map((cond) => this.convertWhereObject(cond)) }
    }
    return this.convertWhereObject(where)
  }

  private convertWhereObject(condition: WhereCondition): Record<string, any> {
    const result: Record<string, any> = {}
    const andGroups: Record<string, any>[] = []
    const orGroups: Record<string, any>[] = []

    for (const [key, value] of Object.entries(condition)) {
      if (key === 'AND') {
        andGroups.push(...this.normalizeLogicalGroup(value))
        continue
      }
      if (key === 'OR') {
        orGroups.push(...this.normalizeLogicalGroup(value))
        continue
      }

      // Regular field -> delegate operator-shape translation
      result[key] = this.translator.translateFieldValue(value as FieldValue)
    }

    if (andGroups.length) result.AND = andGroups
    if (orGroups.length) result.OR = orGroups

    return result
  }

  /**
   * `AND` / `OR` values are arrays of condition objects, each of which may
   * itself nest further AND/OR keys. Recursively convert every entry.
   */
  private normalizeLogicalGroup(value: unknown): Record<string, any>[] {
    const entries = Array.isArray(value) ? value : [value]
    return entries.map((entry) =>
      this.convertWhereObject(entry as WhereCondition)
    )
  }

  // ---------------- SELECT ----------------

  /**
   * NOTE — asymmetry between SelectConfig and Prisma's `select`:
   * Prisma's `select` is INCLUSION-ONLY; it has no `{ field: false }`
   * exclusion concept, whereas `SelectConfig` here explicitly supports
   * excluding fields (see query-params.md `SelectConfig` examples like
   * `{ password: false }`). This converter currently DROPS `false`
   * entries rather than translating them, which only produces correct
   * results when a SelectConfig is used purely as an inclusion list.
   * True exclude-style selects need Prisma's `omit` API (newer client
   * versions) layered in separately — not implemented here yet, flagged
   * for follow-up rather than silently mishandled.
   */
  convertSelect(select: SelectConfig): Record<string, any> {
    const result: Record<string, any> = {}

    for (const [key, value] of Object.entries(select)) {
      if (value === false) continue // see NOTE above
      if (value === true) {
        result[key] = true
        continue
      }
      // Nested SelectConfig (relation field with its own sub-selection)
      result[key] = { select: this.convertSelect(value as SelectConfig) }
    }

    return result
  }

  // ---------------- RELATIONS ----------------

  /**
   * Converts RelationConfig into either Prisma's `include` or `select`
   * shape, depending on the mode the caller is operating in (Prisma
   * disallows mixing the two at the same query level — see `convert()`).
   */
  convertRelations(
    relations: RelationConfig,
    mode: 'select' | 'include',
    selectorConfig?: ModelSelectorConfig
  ): Record<string, any> {
    const result: Record<string, any> = {}

    for (const [key, value] of Object.entries(relations)) {
      if (value === false) {
        // Explicitly excluded relation — nothing to include, skip it
        // rather than emitting `key: false`, which Prisma doesn't accept
        // for relation fields under `include`/`select`.
        continue
      }

      const predefined = selectorConfig?.relations[key]
      console.log('key', key)
      console.log('selectorConfig', selectorConfig)
      if (predefined) {
        // `{ select: {...} }` is valid Prisma syntax for a relation
        // field under both `include` and `select` — no mode branching
        // needed here.
        result[key] = { select: predefined.select }
        continue
      }
      if (value === true) {
        result[key] = true
        continue
      }
      result[key] = this.convertRelationConfigEntry(value, mode)
    }

    return result
  }

  private convertRelationConfigEntry(
    value: RelationEntryConfig,
    mode: 'select' | 'include'
  ): Record<string, any> {
    const entry: Record<string, any> = {}

    if (value.where) entry.where = this.convertWhere(value.where)
    if (value.select) entry.select = this.convertSelect(value.select)
    if (value.relations) {
      // Once inside a relation's `select`, further nested relations must
      // also live under that relation's own `select` (same Prisma rule
      // applied recursively).
      const nestedMode = value.select ? 'select' : mode
      console.log('nested mode', nestedMode)
      entry[nestedMode === 'select' ? 'select' : 'include'] = {
        ...entry[nestedMode === 'select' ? 'select' : 'include'],
        ...this.convertRelations(value.relations, nestedMode)
      }
    }
    if (value.orderBy) entry.orderBy = this.convertOrderBy(value.orderBy)

    return entry
  }

  // ---------------- ORDER BY ----------------

  /**
   * Prisma accepts a plain object for single-field ordering, or an array
   * of single-key objects for multi-field ordering with guaranteed
   * precedence. We always emit an array so field order is never left
   * ambiguous, regardless of how many fields are being sorted.
   */
  convertOrderBy(orderBy: OrderConfig): Record<string, any>[] {
    return Object.entries(orderBy).map(([field, direction]) => ({
      [field]: direction.toLowerCase()
    }))
  }

  // ---------------- POST-QUERY TRANSFORMS ----------------

  /**
   * Collects the `refine` reshape functions for whichever requested
   * relation keys have a selectorConfig entry defining one. Called by
   * the Repository Adapter AFTER the query args were built (this class
   * never executes queries or sees result rows itself).
   */
  resolveTransforms(
    relations: RelationConfig | undefined,
    selectorConfig?: ModelSelectorConfig
  ): RelationTransform[] {
    if (!relations || !selectorConfig) return []

    const transforms: RelationTransform[] = []

    for (const [key, value] of Object.entries(relations)) {
      if (value === false) continue

      const predefined = selectorConfig.relations[key]
      if (predefined?.refine) {
        transforms.push({ refine: predefined.refine })
      }
    }

    return transforms
  }

  /**
   * Applies collected `refine` transforms, in order, to one row or an
   * array of rows.
   */
  applyTransforms<T>(
    data: T | T[] | null,
    transforms: RelationTransform[]
  ): T | T[] | null {
    if (!data || transforms.length === 0) return data

    const applyToOne = (row: any): any =>
      transforms.reduce((acc, transform) => transform.refine(acc), row)

    return Array.isArray(data) ? data.map(applyToOne) : applyToOne(data)
  }
}
