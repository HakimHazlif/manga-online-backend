export interface ObjectLiteral {
  [key: string]: any
}

export interface QueryBuilder<TEntity> {
  select: (selection: string | string[], selectionAliasName?: string) => this

  // select: (selection: string[]) => this

  addSelect(selection: string, selectionAliasName?: string): this

  addSelect(selection: string[]): this

  where: (
    where:
      | string
      | ObjectLiteral
      | ObjectLiteral[]
      | ((qb: QueryBuilder<TEntity>) => string),
    parameters?: ObjectLiteral
  ) => this

  whereInIds: (ids: any[] | any) => this

  andWhere: (
    where:
      | string
      | ObjectLiteral
      | ObjectLiteral[]
      | ((qb: QueryBuilder<TEntity>) => string),
    parameters?: ObjectLiteral
  ) => this

  innerJoin: (
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ) => this

  leftJoin: (
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ) => this

  leftJoinAndSelect: (
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ) => this

  groupBy: (groupBy: string) => this

  orderBy: (sort: string, order?: 'ASC' | 'DESC') => this

  skip: (skip?: number) => this

  limit: (limit?: number) => this

  take: (take?: number) => this

  getManyAndCount: () => Promise<[TEntity[], number]>

  getOne: () => Promise<TEntity | null>

  getMany: () => Promise<TEntity[]>

  getRawOne: () => Promise<any>

  getRawMany: () => Promise<any[]>

  getCount: () => Promise<number>
}

export interface RepositoryConfig {
  findManyOptions: any
  findOneOptions: any
  whereOptions: any
  deleteResult: any
  updateResult: any
  deepPartial: any
  objectId: any
  findOptionsSelect: any
}

export interface IBaseRepository<TEntity, T extends RepositoryConfig> {
  createQueryBuilder: (alias?: string) => QueryBuilder<TEntity>

  find: (options?: T['findManyOptions']) => Promise<TEntity[]>

  findOne: (options: T['findOneOptions']) => Promise<TEntity | null>

  findOneBy: (
    where: T['whereOptions'] | T['whereOptions'][]
  ) => Promise<TEntity | null>

  create<E extends T['deepPartial'] | T['deepPartial'][]>(
    entityLike: E
  ): E extends T['deepPartial'][] ? TEntity[] : TEntity

  save<E extends TEntity | T['deepPartial'] | TEntity[] | T['deepPartial'][]>(
    entityLike: E
  ): E extends (TEntity | T['deepPartial'])[]
    ? Promise<TEntity[]>
    : Promise<TEntity>

  delete: (
    criteria:
      | string
      | number
      | string[]
      | T['whereOptions']
      | Date
      | T['whereOptions'][]
      | T['objectId']
      | number[]
      | Date[]
      | T['objectId'][]
  ) => Promise<T['deleteResult']>

  increment: (
    conditions: T['whereOptions'],
    propertyPath: string,
    value: number | string
  ) => Promise<T['updateResult']>
}
