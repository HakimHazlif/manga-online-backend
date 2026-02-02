import {
  DeepPartial,
  DeleteResult,
  EntityTarget,
  FindManyOptions,
  FindOneOptions,
  FindOptionsWhere,
  ObjectId,
  Repository,
  UpdateResult
} from 'typeorm'
import { IBaseRepository } from '../../types/base.repository'
import { TypeOrmConfig } from '../../types/typeOrm.config'
import { AppDataSource } from '../../config/db'
import { TypeOrmQueryBuilder } from './TypeOrmQueryBuilder.class'
import { ObjectLiteral } from '../../types/objectliteral'
import { QueryBuilder } from '../../types/queryBuilder'
import { TypeOrmOptionsTranslator } from '../../core/typeOrmTranslator'
import { FindOptions } from '../../types/findOptions'

export class TypeOrmRepositoryAdapter<TEntity extends ObjectLiteral>
  implements IBaseRepository<TEntity, TypeOrmConfig<TEntity>>
{
  private typeormRepo: Repository<TEntity>

  constructor(protected entity: EntityTarget<TEntity>) {
    this.typeormRepo = AppDataSource.getRepository(entity)
  }

  createQueryBuilder(alias?: string): QueryBuilder<TEntity> {
    return new TypeOrmQueryBuilder<TEntity>(
      this.typeormRepo.createQueryBuilder(alias)
    )
  }

  async find(options?: FindOptions): Promise<TEntity[]> {
    const typeormFindOptions =
      TypeOrmOptionsTranslator.translateToFindMany<TEntity>(options || {})

    return await this.typeormRepo.find(typeormFindOptions)
  }

  async findOne(options: FindOptions): Promise<TEntity | null> {
    const typeormFindOptions =
      TypeOrmOptionsTranslator.translateToFindOne<TEntity>(options || {})

    return await this.typeormRepo.findOne(typeormFindOptions)
  }

  async findOneBy(
    where: FindOptionsWhere<TEntity> | FindOptionsWhere<TEntity>[]
  ): Promise<TEntity | null> {
    const typeormFindOptions =
      TypeOrmOptionsTranslator.translateToFindOptionsWhere<TEntity>({ where })

    return await this.typeormRepo.findOneBy(typeormFindOptions)
  }

  create(entityLike: DeepPartial<TEntity>): TEntity
  create(entityLike: DeepPartial<TEntity>[]): TEntity[]

  create(
    entityOrArray: DeepPartial<TEntity> | DeepPartial<TEntity>[]
  ): TEntity | TEntity[] {
    if (Array.isArray(entityOrArray)) {
      return this.typeormRepo.create(entityOrArray)
    }
    return this.typeormRepo.create(entityOrArray)
  }

  save(entity: TEntity | DeepPartial<TEntity>): Promise<TEntity>
  save(entity: TEntity[] | DeepPartial<TEntity>[]): Promise<TEntity[]>

  async save(
    entityOrArray:
      | TEntity
      | TEntity[]
      | DeepPartial<TEntity>
      | DeepPartial<TEntity>[]
  ): Promise<TEntity | TEntity[]> {
    if (Array.isArray(entityOrArray)) {
      return await this.typeormRepo.save(entityOrArray)
    }
    return await this.typeormRepo.save(entityOrArray)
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
}
