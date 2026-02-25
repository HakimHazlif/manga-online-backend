import {
  DeepPartial,
  DeleteResult,
  EntityTarget,
  FindOptionsWhere,
  ObjectId,
  Repository,
  UpdateResult
} from 'typeorm'
import { TypeOrmDataSourceManager } from './DataSourceManager'
import { OptionsTranslator } from './OptionsTranslator'
import { TypeOrmQueryBuilder } from './TypeOrmQueryBuilder.class'

import {
  AffectedRowsResult,
  IBaseRepository
} from '../../core/ports/BaseRepository'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import { QueryBuilder } from '../../core/ports/QueryBuilder'
import { FindOptions, WhereCondition } from '../../core/ports/FindOptions'

export class TypeOrmRepositoryAdapter<TEntity extends ObjectLiteral>
  implements IBaseRepository<TEntity>
{
  private typeormRepo: Repository<TEntity>
  private dataSourceManger: TypeOrmDataSourceManager

  constructor(
    protected entity: EntityTarget<TEntity>,
    dataSourceManger?: TypeOrmDataSourceManager
  ) {
    this.dataSourceManger =
      dataSourceManger || TypeOrmDataSourceManager.getInstance()
    this.typeormRepo = this.dataSourceManger
      .getDataSource()
      .getRepository(entity)
  }

  createQueryBuilder(alias?: string): QueryBuilder<TEntity> {
    return new TypeOrmQueryBuilder<TEntity>(
      this.typeormRepo.createQueryBuilder(alias)
    )
  }

  async find(options?: FindOptions): Promise<TEntity[]> {
    const typeormFindOptions = OptionsTranslator.translateToFindMany<TEntity>(
      options || {}
    )

    return await this.typeormRepo.find(typeormFindOptions)
  }

  async findAndCount(options?: FindOptions): Promise<[TEntity[], number]> {
    const typeormFindOptions = OptionsTranslator.translateToFindMany<TEntity>(
      options || {}
    )

    return await this.typeormRepo.findAndCount(typeormFindOptions)
  }

  async findOne(options: FindOptions): Promise<TEntity | null> {
    const typeormFindOptions = OptionsTranslator.translateToFindOne<TEntity>(
      options || {}
    )

    return await this.typeormRepo.findOne(typeormFindOptions)
  }

  async findOneBy(
    where: WhereCondition | WhereCondition[]
  ): Promise<TEntity | null> {
    const typeormFindOptions =
      OptionsTranslator.translateToFindOptionsWhere<TEntity>(where)

    return await this.typeormRepo.findOneBy(typeormFindOptions)
  }

  async findOneById(id: number | string | symbol): Promise<TEntity | null> {
    const typeormFindOptions =
      OptionsTranslator.translateToFindOptionsWhere<TEntity>({ id })

    return await this.typeormRepo.findOneBy(typeormFindOptions)
  }

  async getCount(options: FindOptions): Promise<number> {
    const typeormFindOptions = OptionsTranslator.translateToFindMany<TEntity>(
      options || {}
    )

    const [result, count] =
      await this.typeormRepo.findAndCount(typeormFindOptions)

    return count
  }

  create(entityLike: Partial<TEntity>): Promise<TEntity>
  create(entityLike: Partial<TEntity>[]): Promise<TEntity[]>

  async create(
    data: Partial<TEntity> | Partial<TEntity>[]
  ): Promise<TEntity | TEntity[]> {
    const translatedData: DeepPartial<TEntity> | DeepPartial<TEntity>[] =
      OptionsTranslator.translateForDeepPartial(data)

    if (Array.isArray(translatedData)) {
      const createdItems = this.typeormRepo.create(translatedData)
      return await this.typeormRepo.save(createdItems)
    }

    const createdItem = this.typeormRepo.create(translatedData)
    return await this.typeormRepo.save(createdItem)
  }

  async createOne(data: Partial<TEntity>): Promise<TEntity> {
    const translatedData: DeepPartial<TEntity> =
      OptionsTranslator.translateForDeepPartial(data) as DeepPartial<TEntity>

    const createdItem = this.typeormRepo.create(translatedData)
    return await this.typeormRepo.save(createdItem)
  }

  async createMany(data: Partial<TEntity>[]): Promise<TEntity[]> {
    const translatedData: DeepPartial<TEntity>[] =
      OptionsTranslator.translateForDeepPartial(data) as DeepPartial<TEntity>[]

    const createdItem = this.typeormRepo.create(translatedData)
    return await this.typeormRepo.save(createdItem)
  }

  async update(
    where: WhereCondition | WhereCondition[],
    data: Partial<TEntity>
  ): Promise<TEntity | TEntity[]> {
    const translatedWhere =
      OptionsTranslator.translateToFindOptionsWhere<TEntity>(where)
    const translatedData: DeepPartial<TEntity> =
      OptionsTranslator.translateForDeepPartial(data) as DeepPartial<TEntity>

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

  async findOneAndUpdate(
    findOptions: FindOptions,
    entityLike: Partial<TEntity>
  ): Promise<TEntity | null> {
    const one = await this.findOne(findOptions)

    if (!one) return null

    const translatedData: DeepPartial<TEntity> =
      OptionsTranslator.translateForDeepPartial(
        entityLike
      ) as DeepPartial<TEntity>

    Object.assign(one, translatedData)

    return await this.typeormRepo.save(one)
  }

  // const updatedItem = this.typeormRepo.update(translatedWhere, translatedData)

  async findOneAndDelete(
    where: FindOptionsWhere<TEntity>
  ): Promise<AffectedRowsResult | null> {
    const one = await this.findOne({ where })

    if (!one) return null

    const result = await this.typeormRepo.delete(one)

    return { affected: result?.affected ?? 0 }
  }

  async delete(
    criteria: WhereCondition | WhereCondition[]
  ): Promise<AffectedRowsResult> {
    const translatedWhere =
      OptionsTranslator.translateToFindOptionsWhere(criteria)

    const result = await this.typeormRepo.delete(translatedWhere)

    return { affected: result?.affected ?? 0 }
  }

  async increment(
    conditions: WhereCondition,
    propertyPath: string,
    value: number | string
  ): Promise<AffectedRowsResult> {
    const translatedWhere =
      OptionsTranslator.translateToFindOptionsWhere(conditions)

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
}
