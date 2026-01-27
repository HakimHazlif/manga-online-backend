import {
  DeepPartial,
  DeleteResult,
  EntityTarget,
  FindManyOptions,
  FindOneOptions,
  FindOptionsSelect,
  FindOptionsWhere,
  ObjectId,
  Repository,
  SelectQueryBuilder,
  UpdateResult
} from 'typeorm'
import {
  IBaseRepository,
  ObjectLiteral,
  QueryBuilder,
  RepositoryConfig
} from '../types/base.repository'
import AppDataSource from '../config/db'

export interface TypeOrmConfig<TEntity> extends RepositoryConfig {
  findManyOptions: FindManyOptions<TEntity>
  findOneOptions: FindOneOptions<TEntity>
  whereOptions: FindOptionsWhere<TEntity>
  deleteResult: DeleteResult
  updateResult: UpdateResult
  deepPartial: DeepPartial<TEntity>
  objectId: ObjectId
  findOptionsSelect: FindOptionsSelect<TEntity>
}

export class TypeOrmQueryBuilder<TEntity extends ObjectLiteral>
  implements QueryBuilder<TEntity>
{
  constructor(private queryBuilder: SelectQueryBuilder<TEntity>) {}

  select(selection: string | string[], selectionAliasName?: string): this {
    if (Array.isArray(selection)) {
      this.queryBuilder.select(selection)
      return this
    }

    this.queryBuilder.select(selection, selectionAliasName)
    return this
  }

  addSelect(selection: string, selectionAliasName?: string): this
  addSelect(selection: string[]): this
  addSelect(selection: string | string[], selectionAliasName?: string): this {
    if (Array.isArray(selection)) {
      this.queryBuilder.addSelect(selection)
      return this
    }

    this.queryBuilder.addSelect(selection, selectionAliasName)
    return this
  }

  where(
    where:
      | string
      | ObjectLiteral
      | ObjectLiteral[]
      | ((qb: QueryBuilder<TEntity>) => string),
    parameters?: ObjectLiteral
  ): this {
    this.queryBuilder.where(where, parameters)
    return this
  }

  andWhere(
    where:
      | string
      | ObjectLiteral
      | ObjectLiteral[]
      | ((qb: QueryBuilder<TEntity>) => string),
    parameters?: ObjectLiteral
  ): this {
    this.queryBuilder.andWhere(where, parameters)
    return this
  }

  whereInIds(ids: any[] | any): this {
    this.queryBuilder.whereInIds(ids)
    return this
  }

  innerJoin(
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ): this {
    this.queryBuilder.innerJoin(property, alias, condition, parameters)
    return this
  }

  leftJoin(
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ): this {
    this.queryBuilder.leftJoin(property, alias, condition, parameters)
    return this
  }

  leftJoinAndSelect(property: string, alias: string): this {
    this.queryBuilder.leftJoinAndSelect(property, alias)
    return this
  }

  groupBy(groupBy: string): this {
    this.queryBuilder.groupBy(groupBy)
    return this
  }

  orderBy(sort: string, order?: 'ASC' | 'DESC'): this {
    if (order) {
      this.queryBuilder.orderBy(sort, order)
      return this
    }

    this.queryBuilder.orderBy(sort)
    return this
  }

  skip(skip?: number): this {
    this.queryBuilder.skip(skip)
    return this
  }

  limit(limit?: number): this {
    this.queryBuilder.limit(limit)
    return this
  }

  take(take?: number): this {
    this.queryBuilder.take(take)
    return this
  }

  async getManyAndCount(): Promise<[TEntity[], number]> {
    return await this.queryBuilder.getManyAndCount()
  }

  async getOne(): Promise<TEntity | null> {
    return await this.queryBuilder.getOne()
  }

  async getMany(): Promise<TEntity[]> {
    return await this.queryBuilder.getMany()
  }

  async getRawOne(): Promise<any> {
    return await this.queryBuilder.getRawOne()
  }

  async getRawMany(): Promise<any[]> {
    return await this.queryBuilder.getRawMany()
  }

  async getCount(): Promise<number> {
    return await this.queryBuilder.getCount()
  }
}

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

export class TypeOrmSqlQuery {
  async execute(query: string, parameters?: any[]): Promise<any> {
    return await AppDataSource.query(query, parameters)
  }
}
