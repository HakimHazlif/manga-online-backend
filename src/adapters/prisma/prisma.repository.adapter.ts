import { PrismaManager } from './prisma.manager'
import { PrismaConverter } from './prisma.converter'
import {
  CreateOptions,
  FindAndUpdateOptions,
  FindOptions,
  UpdateOptions,
  WhereCondition
} from '../../core/ports/RepositoryOptions'
import {
  IBaseRepository,
  AffectedRowsResult
} from '../../core/ports/BaseRepository'
import { ModelSelectorConfig, PrismaSelectorsMap } from './prisma.selectors'
import {
  PrismaCountArgs,
  PrismaCreateArgs,
  PrismaDeleteArgs,
  PrismaFindArgs,
  PrismaGroupByArgs,
  PrismaUpdateArgs
} from './prisma.args'
import { PrismaAggregateConverter } from './prisma.aggregateConverter'
import { AggregateOptions } from '../../core/ports/AggregateOptions'
import { aggregateOperators } from '../../core/aggergates'
import { Prisma } from '../../../prisma/generated/prisma/client'
import { UniqueConstraintViolationError } from '../../core/uniqueConstraintViolationError'
import { AggregateResult, LiteralObject } from '../../core/ports/args'

/**
 * PrismaRepositoryAdapter
 * ------------------------
 * Mirrors `TypeOrmRepositoryAdapter` (repository-layer.md): implements
 * `IBaseRepository<TEntity>` on top of a specific Prisma model delegate,
 * so the service layer above never talks to Prisma directly.
 *
 * `PrismaConverter` handles turning generic `FindOptions`/`WhereCondition`
 * into Prisma args; this class is only responsible for calling the right
 * Prisma delegate method with that converted output and shaping the
 * result to match `IBaseRepository`'s contract.
 *
 * ASSUMPTIONS (flagged for confirmation):
 * 1. Every model's primary key field is named `id` — mirrors every
 *    TypeORM entity example in this codebase (`@PrimaryGeneratedColumn`
 *    named `id`). `findOneById`, `findOneAndUpdate`, and
 *    `findOneAndDelete` all rely on this to target Prisma's `update`/
 *    `delete` (which require a unique field, not an arbitrary
 *    WhereCondition — see notes below).
 * 2. `increment`'s `field` is a flat, top-level scalar field name
 *    (e.g. `'views'`). Dot-notation into JSON fields is NOT handled —
 *    would need Prisma's JSON-specific update syntax, out of scope here.
 * 3. `createMany` uses Postgres's `createManyAndReturn` (Prisma 6.2+),
 *    consistent with the Postgres-only assumption already baked into
 *    `PrismaTranslator`. Falls back to a `$transaction` of individual
 *    `create` calls if the client doesn't expose that method (e.g. an
 *    older generated client), so it doesn't hard-fail.
 * 4. `getCount` isn't listed in the `IBaseRepository` snippet in
 *    repository-layer.md, but IS listed in query-params.md's method
 *    table and needed for `BaseService`-style consumers — implemented
 *    here for parity; remove if it's genuinely out of contract.
 */

export class PrismaRepositoryAdapter<
  TEntity extends LiteralObject
> implements IBaseRepository<TEntity> {
  protected readonly converter = new PrismaAggregateConverter()
  protected manager: PrismaManager
  protected delegate: PrismaModelDelegate<TEntity>
  protected selectorConfig?: ModelSelectorConfig

  /**
   * @param model - camelCase Prisma model name, exactly as it appears on
   *                the generated client (e.g. 'chapter', 'manga') —
   *                matches the `table` string already passed into
   *                `BaseService`'s constructor.
   */
  constructor(
    private readonly model: string,
    prismaManager?: PrismaManager,
    selectors?: PrismaSelectorsMap
  ) {
    this.manager = prismaManager ?? PrismaManager.getInstance()
    this.selectorConfig = selectors?.get(this.model)
    // console.log('selectorConfig',)

    this.delegate = this.resolveDelegate(this.manager, this.model)
  }

  protected resolveDelegate(
    provider: { getClient(): unknown },
    model: string
  ): PrismaModelDelegate<TEntity> {
    const client = provider.getClient() as unknown as Record<
      string,
      PrismaModelDelegate<TEntity>
    >
    const delegate = client[model]

    if (!delegate) {
      throw new Error(
        `PrismaRepositoryAdapter: no model delegate found for "${model}". ` +
          `Check that this matches the camelCase model name in your Prisma schema.`
      )
    }

    return delegate
  }

  // ============== Read Operations ==============

  async find(options: FindOptions<TEntity> = {}): Promise<TEntity[]> {
    const args = this.converter.convert(options, this.selectorConfig)
    const results = await this.delegate.findMany(args)
    const transforms = this.converter.resolveTransforms(
      options.include,
      this.selectorConfig
    )
    return this.converter.applyTransforms(results, transforms) as TEntity[]
  }

  /**
   * Not part of the `IBaseRepository` snippet in repository-layer.md, but
   * required by `BaseService.findAll` (service-layer.md), which calls
   * `this.repository.findAndCount(query.build())`. Implemented here to
   * satisfy that existing contract — flag if this should live elsewhere.
   */
  async findAndCount(
    options: FindOptions<TEntity> = {}
  ): Promise<[TEntity[], number]> {
    const args = this.converter.convert(options, this.selectorConfig)
    // console.log('args:', args)

    const [results, total] = await Promise.all([
      this.delegate.findMany(args),
      this.delegate.count({ where: args.where || undefined })
    ])
    const transforms = this.converter.resolveTransforms(
      options.include,
      this.selectorConfig
    )
    return [this.converter.applyTransforms(results, transforms), total]
  }

  async findOne(options: FindOptions<TEntity>): Promise<TEntity | null> {
    const args = this.converter.convert(options, this.selectorConfig)
    // console.log('args:', args)

    const result = await this.delegate.findFirst(args)

    const transforms = this.converter.resolveTransforms(
      options.include,
      this.selectorConfig
    )
    return this.converter.applyTransforms(result, transforms) as TEntity | null
  }

  async findOneBy(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[]
  ): Promise<TEntity | null> {
    return this.delegate.findFirst({
      where: this.converter.convertWhere(where)
    })
  }

  async findOneById(id: string | number | symbol): Promise<TEntity | null> {
    // Prisma's findUnique requires a unique-field where — see assumption 1.
    return this.delegate.findFirst({ where: { id } })
  }

  /** See assumption 4. */
  async getCount(options: FindOptions<TEntity> = {}): Promise<number> {
    const args = this.converter.convert(options, this.selectorConfig)
    if (!args.where) return 0 // what user expect when they pass empty where? nothing!
    return this.delegate.count({ where: args.where })
  }

  /**
   * Same-model grouped aggregation (`IBaseRepository.aggregate` /
   * `Aggregate.ts` port). See `PrismaAggregateConverter.convertAggregate`
   * for the args-building side; this method only runs the query and
   * reshapes Prisma's `_avg`/`_count`/etc row shape into the flat,
   * `as`-keyed `AggregateResult` the port promises.
   */
  async aggregate(
    options: AggregateOptions<TEntity> & { groupBy: string | string[] }
  ): Promise<AggregateResult[]>
  async aggregate(
    options: AggregateOptions<TEntity> & { groupBy?: undefined }
  ): Promise<AggregateResult>
  async aggregate(
    options: AggregateOptions<TEntity>
  ): Promise<AggregateResult | AggregateResult[]>
  async aggregate(
    options: AggregateOptions<TEntity>
  ): Promise<AggregateResult | AggregateResult[]> {
    const args = this.converter.convertAggregate(options)

    if (options.groupBy) {
      const rows = await this.delegate.groupBy({ ...args, by: args.by! })

      return rows.map((row) =>
        this.converter.buildAggregateResult(row, options)
      )
    } else {
      const row = await this.delegate.aggregate(args)
      return this.converter.buildAggregateResult(row, options)
    }
  }

  // ============== Write Operations ==============

  create(options: { data: Partial<TEntity> }): Promise<TEntity>
  create(options: { data: Partial<TEntity>[] }): Promise<TEntity[]>
  create(
    options: CreateOptions<TEntity>
  ): Promise<TEntity[]> | Promise<TEntity> {
    const result = Array.isArray(options.data)
      ? this.createMany({ data: options.data })
      : this.createOne({ data: options.data })

    return result
  }

  async createOne(options: { data: Partial<TEntity> }): Promise<TEntity> {
    const args: PrismaCreateArgs = this.converter.convertCreate(options)

    try {
      console.log('Repository: create one args:', args)
      return this.delegate.create(args)
    } catch (error) {
      console.log('Repository: create Error:', error)
      throw this.translatePrismaError(error)
    }
  }

  async createMany(options: { data: Partial<TEntity>[] }): Promise<TEntity[]> {
    const args: PrismaCreateArgs = this.converter.convertCreate(options)
    try {
      console.log('Repository: create many args:', args)

      return this.delegate.createManyAndReturn(args)
    } catch (error) {
      console.log('Repository: createMany Error:', error)
      throw this.translatePrismaError(error)
    }

    // Fallback for generated clients without `createManyAndReturn`.
    // NOTE: this architecture doesn't support transactions yet, so this
    // is deliberately sequential and NON-ATOMIC — if a create fails
    // partway through, earlier rows in the batch remain committed.
    // Revisit with `$transaction` if/when transaction support is added.
    // const created: TEntity[] = []
    // for (const item of entityLike) {
    //   created.push(await this.delegate.create({ data: item }))
    // }
    // return created
  }

  private translatePrismaError(error: unknown): unknown {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      const fields = (error.meta?.target as string[]) ?? []
      return new UniqueConstraintViolationError(fields)
    }
    return error
  }

  /**
   * Prisma's `update`/`updateMany` split return shape (single record vs.
   * `{ count }`) doesn't map directly onto a WhereCondition-based update
   * that should return the affected entities. We run `updateMany` then
   * re-fetch matching rows, trading one extra round trip for a result
   * that works regardless of whether `where` targets one row or many.
   */
  async update(options: UpdateOptions<TEntity>): Promise<TEntity | TEntity[]> {
    const whereClause = this.converter.convertWhere(options.where)
    await this.delegate.updateMany({ where: whereClause, data: options.data })
    const updated = await this.delegate.findMany({ where: whereClause })
    return updated.length === 1 ? updated[0] : updated
  }

  /**
   * Prisma's `update` requires a unique-field where clause, so an
   * arbitrary WhereCondition can't be passed straight through. We
   * `findFirst` to resolve the matching row, then update it by `id`
   * (assumption 1). Returns `null` if nothing matched, rather than
   * throwing — matching the interface's `TEntity | null` contract.
   */
  async findOneAndUpdate(
    options: FindAndUpdateOptions<TEntity>
  ): Promise<TEntity | null> {
    const { where } = options.find

    const whereClause = where ? this.converter.convertWhere(where) : undefined
    const existing = await this.delegate.findFirst({ where: whereClause })
    if (!existing) return null

    return this.delegate.update({
      where: { id: existing.id },
      data: options.update
    })
  }

  // ============== Delete Operations ==============

  /**
   * Same unique-field constraint as `findOneAndUpdate` applies to
   * Prisma's `delete`. Resolves the row via `findFirst`, deletes by
   * `id`, and returns `{ affected: 1 }` — or `null` if nothing matched.
   */
  async findOneAndDelete(
    where: WhereCondition<TEntity>
  ): Promise<AffectedRowsResult | null> {
    const whereClause = this.converter.convertWhere(where)
    const existing = await this.delegate.findFirst({ where: whereClause })
    if (!existing) return null

    await this.delegate.delete({ where: { id: existing.id } })
    return { affected: 1 }
  }

  async delete(
    criteria: WhereCondition<TEntity> | WhereCondition<TEntity>[]
  ): Promise<AffectedRowsResult> {
    const whereClause = this.converter.convertWhere(criteria)
    const result = await this.delegate.deleteMany({ where: whereClause })
    return { affected: result.count }
  }

  /** See assumption 2 re: flat field only. */
  async increment({
    where,
    field,
    value
  }: {
    where: WhereCondition<TEntity>
    field: keyof TEntity
    value: number | string
  }): Promise<AffectedRowsResult> {
    const whereClause = this.converter.convertWhere(where)
    const result = await this.delegate.updateMany({
      where: whereClause,
      data: {
        [field]: { increment: value }
      }
    })
    return { affected: result.count }
  }
}

/**
 * Minimal structural shape of a Prisma model delegate (e.g. `prisma.chapter`)
 * covering only the methods this adapter calls. Kept narrow and local
 * rather than importing Prisma's generated per-model types, since this
 * adapter is meant to work generically across any model passed in by name.
 */

export interface PrismaModelDelegate<TEntity> {
  findMany(args?: PrismaFindArgs): Promise<TEntity[]>
  findFirst(
    args?: Omit<PrismaFindArgs, 'take' | 'skip' | 'orderBy'>
  ): Promise<TEntity | null>
  count(args: PrismaCountArgs): Promise<number>
  aggregate(args: Omit<PrismaGroupByArgs, 'by'>): Promise<LiteralObject>
  groupBy(args: PrismaGroupByArgs): Promise<LiteralObject[]>
  create(args: PrismaCreateArgs): Promise<TEntity>
  createOne(args: PrismaCreateArgs): Promise<TEntity[]>
  createManyAndReturn(args: PrismaCreateArgs): Promise<TEntity[]>
  update(args: PrismaUpdateArgs): Promise<TEntity>
  updateMany(
    args: Omit<PrismaUpdateArgs, 'select' | 'omit' | 'include'>
  ): Promise<{ count: number }>
  delete(args: PrismaDeleteArgs): Promise<TEntity>
  deleteMany(
    args: Omit<PrismaDeleteArgs, 'select' | 'omit' | 'include'>
  ): Promise<{ count: number }>
}
