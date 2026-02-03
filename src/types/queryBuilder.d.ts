export interface QueryBuilder<TEntity> {
  select: (
    selection: string | string[],
    selectionAliasName?: string
  ) => QueryBuilder<TEntity>

  addSelect(
    selection: string,
    selectionAliasName?: string
  ): QueryBuilder<TEntity>

  addSelect(selection: string[]): QueryBuilder<TEntity>

  where: (
    where:
      | string
      | ObjectLiteral
      | ObjectLiteral[]
      | ((qb: QueryBuilder<TEntity>) => string),
    parameters?: ObjectLiteral
  ) => QueryBuilder<TEntity>

  whereInIds: (ids: any[] | any) => QueryBuilder<TEntity>

  andWhere: (
    where:
      | string
      | ObjectLiteral
      | ObjectLiteral[]
      | ((qb: QueryBuilder<TEntity>) => string),
    parameters?: ObjectLiteral
  ) => QueryBuilder<TEntity>

  innerJoin: (
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ) => QueryBuilder<TEntity>

  leftJoin: (
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ) => QueryBuilder<TEntity>

  leftJoinAndSelect: (
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ) => QueryBuilder<TEntity>

  groupBy: (groupBy: string) => QueryBuilder<TEntity>

  orderBy: (sort: string, order?: 'ASC' | 'DESC') => QueryBuilder<TEntity>

  skip: (skip?: number) => QueryBuilder<TEntity>

  limit: (limit?: number) => QueryBuilder<TEntity>

  take: (take?: number) => QueryBuilder<TEntity>

  getManyAndCount: () => Promise<[TEntity[], number]>

  getOne: () => Promise<TEntity | null>

  getMany: () => Promise<TEntity[]>

  getRawOne: () => Promise<any>

  getRawMany: () => Promise<any[]>

  getCount: () => Promise<number>
}
