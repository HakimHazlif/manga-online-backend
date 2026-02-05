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
import { TypeOrmConfig } from './config/TypeOrmConfig'

import { IBaseRepository } from '../../core/ports/BaseRepository'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import { QueryBuilder } from '../../core/ports/QueryBuilder'
import { FindOptions } from '../../core/ports/FindOptions'

export class RepositoryAdapter<TEntity extends ObjectLiteral>
  implements IBaseRepository<TEntity, TypeOrmConfig<TEntity>>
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

  async findOne(options: FindOptions): Promise<TEntity | null> {
    const typeormFindOptions = OptionsTranslator.translateToFindOne<TEntity>(
      options || {}
    )

    return await this.typeormRepo.findOne(typeormFindOptions)
  }

  async findOneBy(
    where: FindOptionsWhere<TEntity> | FindOptionsWhere<TEntity>[]
  ): Promise<TEntity | null> {
    const typeormFindOptions =
      OptionsTranslator.translateToFindOptionsWhere<TEntity>(where)

    return await this.typeormRepo.findOneBy(typeormFindOptions)
  }

  create(entityLike: Partial<TEntity>): TEntity
  create(entityLike: Partial<TEntity>[]): TEntity[]

  create(data: Partial<TEntity> | Partial<TEntity>[]): TEntity | TEntity[] {
    const translatedData: DeepPartial<TEntity> | DeepPartial<TEntity>[] =
      OptionsTranslator.translateForDeepPartial(data)

    if (Array.isArray(translatedData)) {
      return this.typeormRepo.create(translatedData)
    }
    return this.typeormRepo.create(translatedData)
  }

  save(entity: TEntity | Partial<TEntity>): Promise<TEntity>
  save(entity: TEntity[] | Partial<TEntity>[]): Promise<TEntity[]>

  async save(
    data: TEntity | TEntity[] | Partial<TEntity> | Partial<TEntity>[]
  ): Promise<TEntity | TEntity[]> {
    const translatedData: DeepPartial<TEntity> | DeepPartial<TEntity>[] =
      OptionsTranslator.translateForDeepPartial(data)

    if (Array.isArray(translatedData)) {
      return await this.typeormRepo.save(translatedData)
    }
    return await this.typeormRepo.save(translatedData)
  }

  async delete(
    criteria:
      | string
      | number
      | string[]
      | FindOptionsWhere<TEntity>
      | FindOptionsWhere<TEntity>[]
      | Date
      | ObjectId
      | number[]
      | Date[]
      | ObjectId[]
  ): Promise<DeleteResult> {
    return await this.typeormRepo.delete(criteria)
  }

  async increment(
    conditions: FindOptionsWhere<TEntity>,
    propertyPath: string,
    value: number | string
  ): Promise<UpdateResult> {
    return await this.typeormRepo.increment(conditions, propertyPath, value)
  }

  getTypeOrmRepository(): Repository<TEntity> {
    return this.typeormRepo
  }

  getDataSource() {
    return this.dataSourceManger.getDataSource()
  }
}
