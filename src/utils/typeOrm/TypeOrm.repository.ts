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

  async find(options?: FindManyOptions<TEntity>): Promise<TEntity[]> {
    return await this.typeormRepo.find(options)
  }

  async findOne(options: FindOneOptions<TEntity>): Promise<TEntity | null> {
    return await this.typeormRepo.findOne(options)
  }

  async findOneBy(
    where: FindOptionsWhere<TEntity> | FindOptionsWhere<TEntity>[]
  ): Promise<TEntity | null> {
    return await this.typeormRepo.findOneBy(where)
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
