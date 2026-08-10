import { PrismaManager } from './prisma.manager'
import { PrismaConverter } from './prisma.converter'
import { FindOptions, WhereCondition } from '../../core/ports/FindOptions'
import {
  IBaseRepository,
  AffectedRowsResult
} from '../../core/ports/BaseRepository'
import { ModelSelectorConfig, PrismaSelectorsMap } from './prisma.selectors'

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
 * 2. `increment`'s `propertyPath` is a flat, top-level scalar field name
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
export class PrismaRepositoryAdapter<TEntity extends Record<string, any>>
  implements IBaseRepository<TEntity>
{
  private readonly converter = new PrismaConverter()
  private readonly manager: PrismaManager
  private readonly delegate: PrismaModelDelegate<TEntity>
  private readonly selectorConfig?: ModelSelectorConfig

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
    this.selectorConfig = selectors?.get(model)
    // console.log('selectorConfig',)

    const manager = prismaManager ?? PrismaManager.getInstance()
    const client = manager.getClient() as unknown as Record<
      string,
      PrismaModelDelegate<TEntity>
    >
    this.delegate = client[this.model]

    if (!this.delegate) {
      throw new Error(
        `PrismaRepositoryAdapter: no model delegate found for "${this.model}". ` +
          `Check that this matches the camelCase model name in your Prisma schema.`
      )
    }
  }

  // ============== Read Operations ==============

  async find(options: FindOptions = {}): Promise<TEntity[]> {
    const args = this.converter.convert(options, this.selectorConfig)
    console.log('find many arguments', args)
    const results = await this.delegate.findMany(args)
    const transforms = this.converter.resolveTransforms(
      options.relations,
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
  async findAndCount(options: FindOptions = {}): Promise<[TEntity[], number]> {
    const args = this.converter.convert(options, this.selectorConfig)
    const [results, total] = await Promise.all([
      this.delegate.findMany(args),
      this.delegate.count({ where: args.where })
    ])
    const transforms = this.converter.resolveTransforms(
      options.relations,
      this.selectorConfig
    )
    return [
      this.converter.applyTransforms(results, transforms) as TEntity[],
      total
    ]
  }

  async findOne(options: FindOptions): Promise<TEntity | null> {
    const args = this.converter.convert(options, this.selectorConfig)
    const result = await this.delegate.findFirst(args)

    const transforms = this.converter.resolveTransforms(
      options.relations,
      this.selectorConfig
    )
    return this.converter.applyTransforms(result, transforms) as TEntity | null
  }

  async findOneBy(
    where: WhereCondition | WhereCondition[]
  ): Promise<TEntity | null> {
    return this.delegate.findFirst({
      where: this.converter.convertWhere(where)
    })
  }

  async findOneById(id: string | number | symbol): Promise<TEntity | null> {
    // Prisma's findUnique requires a unique-field where — see assumption 1.
    return this.delegate.findFirst({ where: { id } as WhereCondition })
  }

  /** See assumption 4. */
  async getCount(options: FindOptions = {}): Promise<number> {
    const args = this.converter.convert(options, this.selectorConfig)
    return this.delegate.count({ where: args.where })
  }

  // ============== Write Operations ==============

  create<E extends Partial<TEntity> | Partial<TEntity>[]>(
    entityLike: E
  ): E extends Partial<TEntity>[] ? Promise<TEntity[]> : Promise<TEntity> {
    const result = Array.isArray(entityLike)
      ? this.createMany(entityLike as Partial<TEntity>[])
      : this.createOne(entityLike as Partial<TEntity>)

    return result as E extends Partial<TEntity>[]
      ? Promise<TEntity[]>
      : Promise<TEntity>
  }

  async createOne(entityLike: Partial<TEntity>): Promise<TEntity> {
    return this.delegate.create({ data: entityLike })
  }

  async createMany(entityLike: Partial<TEntity>[]): Promise<TEntity[]> {
    // See assumption 3.
    if (typeof this.delegate.createManyAndReturn === 'function') {
      return this.delegate.createManyAndReturn({ data: entityLike })
    }

    // Fallback for generated clients without `createManyAndReturn`.
    // NOTE: this architecture doesn't support transactions yet, so this
    // is deliberately sequential and NON-ATOMIC — if a create fails
    // partway through, earlier rows in the batch remain committed.
    // Revisit with `$transaction` if/when transaction support is added.
    const created: TEntity[] = []
    for (const item of entityLike) {
      created.push(await this.delegate.create({ data: item }))
    }
    return created
  }

  /**
   * Prisma's `update`/`updateMany` split return shape (single record vs.
   * `{ count }`) doesn't map directly onto a WhereCondition-based update
   * that should return the affected entities. We run `updateMany` then
   * re-fetch matching rows, trading one extra round trip for a result
   * that works regardless of whether `where` targets one row or many.
   */
  async update(
    where: WhereCondition,
    entityLike: Partial<TEntity>
  ): Promise<TEntity | TEntity[]> {
    const whereClause = this.converter.convertWhere(where)
    await this.delegate.updateMany({ where: whereClause, data: entityLike })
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
    where: WhereCondition,
    entityLike: Partial<TEntity>
  ): Promise<TEntity | null> {
    const whereClause = this.converter.convertWhere(where)
    const existing = await this.delegate.findFirst({ where: whereClause })
    if (!existing) return null

    return this.delegate.update({
      where: { id: existing.id },
      data: entityLike
    })
  }

  // ============== Delete Operations ==============

  /**
   * Same unique-field constraint as `findOneAndUpdate` applies to
   * Prisma's `delete`. Resolves the row via `findFirst`, deletes by
   * `id`, and returns `{ affected: 1 }` — or `null` if nothing matched.
   */
  async findOneAndDelete(
    where: WhereCondition
  ): Promise<AffectedRowsResult | null> {
    const whereClause = this.converter.convertWhere(where)
    const existing = await this.delegate.findFirst({ where: whereClause })
    if (!existing) return null

    await this.delegate.delete({ where: { id: existing.id } })
    return { affected: 1 }
  }

  async delete(
    criteria: WhereCondition | WhereCondition[]
  ): Promise<AffectedRowsResult> {
    const whereClause = this.converter.convertWhere(criteria)
    const result = await this.delegate.deleteMany({ where: whereClause })
    return { affected: result.count }
  }

  /** See assumption 2 re: flat propertyPath only. */
  async increment(
    conditions: WhereCondition,
    propertyPath: string,
    value: number | string
  ): Promise<AffectedRowsResult> {
    const whereClause = this.converter.convertWhere(conditions)
    const result = await this.delegate.updateMany({
      where: whereClause,
      data: {
        [propertyPath]: { increment: value }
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
interface PrismaModelDelegate<TEntity> {
  findMany(args?: any): Promise<TEntity[]>
  findFirst(args?: any): Promise<TEntity | null>
  count(args?: any): Promise<number>
  create(args: { data: any }): Promise<TEntity>
  createManyAndReturn?(args: { data: any[] }): Promise<TEntity[]>
  update(args: { where: any; data: any }): Promise<TEntity>
  updateMany(args: { where: any; data: any }): Promise<{ count: number }>
  delete(args: { where: any }): Promise<TEntity>
  deleteMany(args: { where: any }): Promise<{ count: number }>
}
