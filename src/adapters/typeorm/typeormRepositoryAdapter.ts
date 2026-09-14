import {
  DeepPartial,
  EntityTarget,
  FindOptionsWhere,
  Repository
} from 'typeorm'
import {
  AffectedRowsResult,
  IBaseRepository
} from '../../core/ports/BaseRepository'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import {
  CreateOptions,
  FindAndUpdateOptions,
  FindOptions,
  UpdateOptions,
  WhereCondition
} from '../../core/ports/RepositoryOptions'
import { FindOptionsTranslator } from './findOptionsTranslator'
import { TypeOrmDataSourceManager } from './typeOrmDataSourceManager'
import { AggregateResult } from '../prisma/prisma.args'
import { AggregateOptions } from '../../core/ports/AggregateOptions'

export class TypeOrmRepositoryAdapter<TEntity extends ObjectLiteral>
  implements IBaseRepository<TEntity>
{
  readonly REPOSITORY_ID: symbol
  private typeormRepo: Repository<TEntity>
  private dataSourceManger: TypeOrmDataSourceManager

  constructor(
    protected entity: EntityTarget<TEntity>,
    readonly repoSymbol: symbol,
    dataSourceManger?: TypeOrmDataSourceManager
  ) {
    this.REPOSITORY_ID = repoSymbol
    this.dataSourceManger =
      dataSourceManger || TypeOrmDataSourceManager.getInstance()
    this.typeormRepo = this.dataSourceManger
      .getDataSource()
      .getRepository(entity)
  }

  async find(options?: FindOptions<TEntity>): Promise<TEntity[]> {
    const typeormFindOptions =
      FindOptionsTranslator.translateToFindMany<TEntity>(options || {})

    return await this.typeormRepo.find(typeormFindOptions)
  }

  async findAndCount(
    options?: FindOptions<TEntity>
  ): Promise<[TEntity[], number]> {
    const typeormFindOptions =
      FindOptionsTranslator.translateToFindMany<TEntity>(options || {})

    return await this.typeormRepo.findAndCount(typeormFindOptions)
  }

  async findOne(options: FindOptions<TEntity>): Promise<TEntity | null> {
    const typeormFindOptions =
      FindOptionsTranslator.translateToFindOne<TEntity>(options || {})

    return await this.typeormRepo.findOne(typeormFindOptions)
  }

  async findOneBy(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[]
  ): Promise<TEntity | null> {
    const typeormFindOptions =
      FindOptionsTranslator.translateToFindOptionsWhere<TEntity>(where)

    return await this.typeormRepo.findOneBy(typeormFindOptions)
  }

  async findOneById(id: number | string | symbol): Promise<TEntity | null> {
    const typeormFindOptions =
      FindOptionsTranslator.translateToFindOptionsWhere<TEntity>({ id })

    return await this.typeormRepo.findOneBy(typeormFindOptions)
  }

  async getCount(options: FindOptions<TEntity>): Promise<number> {
    const typeormFindOptions =
      FindOptionsTranslator.translateToFindMany<TEntity>(options || {})

    const [result, count] =
      await this.typeormRepo.findAndCount(typeormFindOptions)

    return count
  }

  create(options: { data: Partial<TEntity> }): Promise<TEntity>
  create(options: { data: Partial<TEntity>[] }): Promise<TEntity[]>

  async create(options: CreateOptions<TEntity>): Promise<TEntity | TEntity[]> {
    const translatedData: DeepPartial<TEntity> | DeepPartial<TEntity>[] =
      FindOptionsTranslator.translateForDeepPartial(options.data)

    if (Array.isArray(translatedData)) {
      const createdItems = this.typeormRepo.create(translatedData)
      return await this.typeormRepo.save(createdItems)
    }

    const createdItem = this.typeormRepo.create(translatedData)
    return await this.typeormRepo.save(createdItem)
  }

  async createOne({ data }: { data: Partial<TEntity> }): Promise<TEntity> {
    const translatedData: DeepPartial<TEntity> =
      FindOptionsTranslator.translateForDeepPartial(
        data
      ) as DeepPartial<TEntity>

    const createdItem = this.typeormRepo.create(translatedData)
    return await this.typeormRepo.save(createdItem)
  }

  async createMany({ data }: { data: Partial<TEntity>[] }): Promise<TEntity[]> {
    const translatedData: DeepPartial<TEntity>[] =
      FindOptionsTranslator.translateForDeepPartial(
        data
      ) as DeepPartial<TEntity>[]

    const createdItem = this.typeormRepo.create(translatedData)
    return await this.typeormRepo.save(createdItem)
  }

  async update({
    data,
    where
  }: UpdateOptions<TEntity>): Promise<TEntity | TEntity[]> {
    const translatedWhere =
      FindOptionsTranslator.translateToFindOptionsWhere<TEntity>(where)
    const translatedData: DeepPartial<TEntity> =
      FindOptionsTranslator.translateForDeepPartial(
        data
      ) as DeepPartial<TEntity>

    const items: TEntity[] = await this.typeormRepo.find({
      where: translatedWhere
    })

    if (items.length === 0) return []

    items.forEach((item: TEntity) => {
      Object.assign(item, translatedData)
    })

    const saved = await this.typeormRepo.save(items)

    if (saved.length === 1) return items[0]
    else return items
  }

  async findOneAndUpdate({
    findOptions,
    data
  }: FindAndUpdateOptions<TEntity>): Promise<TEntity | null> {
    const one = await this.findOne(findOptions)

    if (!one) return null

    const translatedData: DeepPartial<TEntity> =
      FindOptionsTranslator.translateForDeepPartial(
        data
      ) as DeepPartial<TEntity>

    Object.assign(one, translatedData)

    return await this.typeormRepo.save(one)
  }

  // const updatedItem = this.typeormRepo.update(translatedWhere, translatedData)

  async findOneAndDelete(
    where: WhereCondition<TEntity>
  ): Promise<AffectedRowsResult | null> {
    const one = await this.findOne({ where })

    if (!one) return null

    const result = await this.typeormRepo.delete(one)

    return { affected: result?.affected ?? 0 }
  }

  async delete(
    criteria: WhereCondition<TEntity> | WhereCondition<TEntity>[]
  ): Promise<AffectedRowsResult> {
    const translatedWhere =
      FindOptionsTranslator.translateToFindOptionsWhere(criteria)

    const result = await this.typeormRepo.delete(translatedWhere)

    return { affected: result?.affected ?? 0 }
  }

  async increment({
    where,
    propertyPath,
    value
  }: {
    where: WhereCondition<TEntity>
    propertyPath: string
    value: number | string
  }): Promise<AffectedRowsResult> {
    const translatedWhere =
      FindOptionsTranslator.translateToFindOptionsWhere(where)

    const updatedItem = await this.typeormRepo.increment(
      translatedWhere,
      propertyPath,
      value
    )

    return {
      affected: updatedItem?.affected ?? 0
    }
  }

  getTypeOrmRepository(): Repository<TEntity> {
    return this.typeormRepo
  }

  aggregate(
    options: AggregateOptions<TEntity> & { groupBy: string | string[] }
  ): Promise<AggregateResult[]>
  aggregate(
    options: AggregateOptions<TEntity> & { groupBy?: undefined }
  ): Promise<AggregateResult>
  aggregate(
    options: AggregateOptions<TEntity>
  ): Promise<AggregateResult | AggregateResult[]>
  aggregate(
    options: AggregateOptions<TEntity>
  ): Promise<AggregateResult | AggregateResult[]> {
    return Promise.resolve([] as AggregateResult[])
  }
}
