export interface OrmModule {
  createModule<
    T extends ObjectLiteral,
    S extends BaseService<T>,
    C extends BaseController<T, S>
  >(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: IBaseRepository<T, TypeOrmConfig<T>>) => S,
    ControllerClass: new (service: S) => C
  ): { service: S; controller: C }
}
