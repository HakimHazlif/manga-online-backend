export interface QueryBuilder<TEntity> {
  select: (selection: string | string[], selectionAliasName?: string) => this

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
