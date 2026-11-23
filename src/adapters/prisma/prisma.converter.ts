import { PrismaTranslator, FieldValue } from './prisma.translator'
import {
  FindOptions,
  WhereCondition,
  SelectConfig,
  IncludeConfig,
  OrderConfig,
  CreateOptions
} from '../../core/ports/RepositoryOptions'
import {
  ModelSelectorConfig,
  PrismaSelectShape,
  RelationSelectorConfig
} from './prisma.selectors'
import { PrismaFindArgs } from './prisma.args'
import { LiteralObject, Primitive } from '../../core/ports/args'
import { PrismaCreateArgs } from './prisma.methodArgs'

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

export interface IncludeTransform {
  refine: (data: any) => any
}

type IncludeEntryConfig<T> = {
  where?: WhereCondition<T>
  select?: SelectConfig<T>
  include?: IncludeConfig<T>
  orderBy?: OrderConfig<T>
}

export class PrismaConverter {
  protected translator = new PrismaTranslator()

  convert<T>(
    options: FindOptions<T>,
    selectorConfig?: ModelSelectorConfig
  ): PrismaFindArgs {
    const args: PrismaFindArgs = {}

    console.log('Converter: convert options:', options)
    console.log('Converter: selectorConfig:', selectorConfig)

    if (options.where) {
      args.where = this.convertWhere(options.where)
    }

    // Prisma cannot mix `select` and `include` at the same query level.
    // If both select and relations are provided, relations are folded
    // INTO select (as Prisma requires for relation fields under select).
    if (options.select && options.include) {
      args.select = {
        ...this.convertSelect(options.select),
        ...this.convertInclude(options.include, 'select', selectorConfig)
      }
    } else if (options.select) {
      args.select = this.convertSelect(options.select)
    } else if (options.include) {
      args.include = this.convertInclude(
        options.include,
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
  convertWhere<T>(
    where: WhereCondition<T> | WhereCondition<T>[]
  ): Record<string, any> {
    if (Array.isArray(where)) {
      return { OR: where.map((cond) => this.convertWhereObject(cond)) }
    }
    return this.convertWhereObject(where)
  }

  private convertWhereObject<T>(
    condition: WhereCondition<T>
  ): Record<string, any> {
    const result: Record<string, any> = {}
    const andGroups: Record<string, any>[] = []
    const orGroups: Record<string, any>[] = []

    for (const key of Object.keys(condition) as Array<keyof T>) {
      const value = condition[key]

      if (key === 'AND') {
        andGroups.push(...this.normalizeLogicalGroup(value))
        continue
      }

      if (key === 'OR') {
        orGroups.push(...this.normalizeLogicalGroup(value))
        continue
      }

      result[key as string] = this.translator.translateFieldValue(
        value as FieldValue
      )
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
    return entries.map((entry) => this.convertWhereObject(entry))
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
  convertSelect<T>(select: SelectConfig<T>): Record<string, any> {
    const result: Record<string, any> = {}

    for (const key of Object.keys(select) as Array<keyof T>) {
      const value = select[key]

      if (value === undefined || value === false) continue

      if (value === true) {
        result[key as string] = true
        continue
      }

      result[key as string] = {
        select: this.convertSelect(value)
      }
    }

    return result
  }

  // ---------------- RELATIONS ----------------
  /**
{
  where: { slug: 'sakamoto-days' },
  include: { categories: true, status: true },
  select: {
    name: true,
    slug: true,
    statusId: true,
    typeId: true,
    otherNames: true,
    releaseDate: true,
    summary: true,
    cover: true,
    hot: true,
    caution: true,
    views: true,
    bulkStatus: true,
    artist: true,
    id: true,
    createdAt: true,
    updatedAt: true
  }
}

 */
  /**
   * Converts IncludeConfig into either Prisma's `include` or `select`
   * shape, depending on the mode the caller is operating in (Prisma
   * disallows mixing the two at the same query level — see `convert()`).
   */
  convertInclude<T>(
    include: IncludeConfig<T>,
    mode: 'select' | 'include',
    selectorConfig?: ModelSelectorConfig
  ): Record<string, any> {
    const result: Record<string, any> = {}

    for (const key of Object.keys(include) as Array<keyof T>) {
      const value = include[key]

      if (value === undefined || value === false) {
        continue
      }

      const predefined = selectorConfig?.include[key as string]

      if (value === true && predefined?.select) {
        result[key as string] = { select: predefined?.select }
        continue
      }
      if (value === true && !predefined?.select) {
        result[key as string] = true
        continue
      }

      result[key as string] = this.convertIncludeConfigEntry(
        value as IncludeEntryConfig<T>,
        mode,
        predefined?.select
      )
    }

    return result
  }

  private convertIncludeConfigEntry<T>(
    value: IncludeEntryConfig<T>,
    mode: 'select' | 'include',
    defaultSelect?: PrismaSelectShape
  ): Record<string, any> {
    const entry: Record<string, any> = {}

    if (value.where) entry.where = this.convertWhere(value.where)
    if (value.select)
      entry.select = this.convertSelect(
        value.select ??
          defaultSelect ?? { id: true, createdAt: true, updatedAt: true }
      )
    if (value.include) {
      // Once inside a relation's `select`, further nested include must
      // also live under that relation's own `select` (same Prisma rule
      // applied recursively).
      const nestedMode = value.select ? 'select' : mode
      console.log('nested mode', nestedMode)
      entry[nestedMode === 'select' ? 'select' : 'include'] = {
        ...entry[nestedMode === 'select' ? 'select' : 'include'],
        ...this.convertInclude(value.include, nestedMode)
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
  convertOrderBy<T>(orderBy: OrderConfig<T>): Record<string, any>[] {
    const result: Record<string, any>[] = []

    for (const field of Object.keys(orderBy) as Array<keyof T>) {
      const direction = orderBy[field]

      if (direction === undefined) continue

      result.push({
        [field as string]: direction.toLowerCase()
      })
    }

    return result
  }

  convertCreateQuery<T>(createQuery: CreateOptions<T>) {
    return Object.entries(createQuery.data).reduce<LiteralObject>(
      (obj, [key, value]) => {
        if (typeof value === 'object' || Array.isArray(value)) {
          return {
            ...obj,
            [key]: {
              create: value
            }
          }
        }

        obj[key] = value
        return obj
      },
      {}
    )
  }

  // ---------------- POST-QUERY TRANSFORMS ----------------

  /**
   * Collects the `refine` reshape functions for whichever requested
   * relation keys have a selectorConfig entry defining one. Called by
   * the Repository Adapter AFTER the query args were built (this class
   * never executes queries or sees result rows itself).
   */
  resolveTransforms<T>(
    include: IncludeConfig<T> | undefined,
    selectorConfig?: ModelSelectorConfig
  ): IncludeTransform[] {
    if (!include || !selectorConfig) return []

    const transforms: IncludeTransform[] = []

    for (const [key, value] of Object.entries(include)) {
      if (value === false) continue

      const predefined = selectorConfig.include[key]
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
  applyTransforms<T>(data: T, transforms: IncludeTransform[]): T
  applyTransforms<T>(data: T[], transforms: IncludeTransform[]): T[]
  applyTransforms<T>(data: null, transforms: IncludeTransform[]): null
  applyTransforms<T>(
    data: T | T[] | null,
    transforms: IncludeTransform[]
  ): T | T[] | null {
    if (!data || transforms.length === 0) return data

    const applyToOne = (row: any): any =>
      transforms.reduce((acc, transform) => transform.refine(acc), row)

    return Array.isArray(data) ? data.map(applyToOne) : applyToOne(data)
  }

  convertCreate<T>({ data }: { data: Partial<T> }): PrismaCreateArgs
  convertCreate<T>({ data }: { data: Partial<T>[] }): PrismaCreateArgs
  convertCreate<T>({ data }: { data: Partial<T> }): PrismaCreateArgs {
    return {
      data: this.convertCreateData(data)
    }
  }

  convertCreateData<T>(data: Partial<T>): LiteralObject
  convertCreateData<T>(data: Partial<T>[]): LiteralObject[]
  convertCreateData<T>(
    data: Partial<T> | Partial<T>[]
  ): LiteralObject | LiteralObject[] {
    if (Array.isArray(data)) {
      return data.map((el) => this.convertCreateData(el))
    }

    const result: LiteralObject | LiteralObject[] = {}

    Object.entries(data).forEach(([key, value]) => {
      if (value === null || value === undefined) {
        result[key] = value
      } else if (Array.isArray(value)) {
        result[key] = {
          create: this.convertCreateData(value)
        }
      } else if (typeof value === 'object' && !(value instanceof Date)) {
        result[key] = {
          create: this.convertCreateData(value)
        }
      } else {
        result[key] = value as Primitive
      }
    })

    return result
  }
}
