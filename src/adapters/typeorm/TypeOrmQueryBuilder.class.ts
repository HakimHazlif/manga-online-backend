import { SelectQueryBuilder } from 'typeorm'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import { QueryBuilder } from '../../core/ports/QueryBuilder'

export class TypeOrmQueryBuilder<TEntity extends ObjectLiteral>
  implements QueryBuilder<TEntity>
{
  constructor(private queryBuilder: SelectQueryBuilder<TEntity>) {}

  select(
    selection: string | string[],
    selectionAliasName?: string
  ): QueryBuilder<TEntity> {
    if (Array.isArray(selection)) {
      this.queryBuilder.select(selection)
      return this
    }

    this.queryBuilder.select(selection, selectionAliasName)
    return this
  }

  addSelect(
    selection: string,
    selectionAliasName?: string
  ): QueryBuilder<TEntity>
  addSelect(selection: string[]): QueryBuilder<TEntity>
  addSelect(
    selection: string | string[],
    selectionAliasName?: string
  ): QueryBuilder<TEntity> {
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
  ): QueryBuilder<TEntity> {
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
  ): QueryBuilder<TEntity> {
    this.queryBuilder.andWhere(where, parameters)
    return this
  }

  whereInIds(ids: any[] | any): QueryBuilder<TEntity> {
    this.queryBuilder.whereInIds(ids)
    return this
  }

  innerJoin(
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ): QueryBuilder<TEntity> {
    this.queryBuilder.innerJoin(property, alias, condition, parameters)
    return this
  }

  leftJoin(
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ): QueryBuilder<TEntity> {
    this.queryBuilder.leftJoin(property, alias, condition, parameters)
    return this
  }

  leftJoinAndSelect(property: string, alias: string): QueryBuilder<TEntity> {
    this.queryBuilder.leftJoinAndSelect(property, alias)
    return this
  }

  groupBy(groupBy: string): QueryBuilder<TEntity> {
    this.queryBuilder.groupBy(groupBy)
    return this
  }

  orderBy(sort: string, order?: 'ASC' | 'DESC'): QueryBuilder<TEntity> {
    if (order) {
      this.queryBuilder.orderBy(sort, order)
      return this
    }

    this.queryBuilder.orderBy(sort)
    return this
  }

  skip(skip?: number): QueryBuilder<TEntity> {
    this.queryBuilder.skip(skip)
    return this
  }

  limit(limit?: number): QueryBuilder<TEntity> {
    this.queryBuilder.limit(limit)
    return this
  }

  take(take?: number): QueryBuilder<TEntity> {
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
