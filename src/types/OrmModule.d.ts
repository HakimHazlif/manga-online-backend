import { RepositoryConfig } from './base.repository'

export interface OrmModule {
  createModule<
    T extends ObjectLiteral,
    S extends BaseService<T>,
    C extends BaseController<T, S>
  >(
    entityName: keyof RepoRegistry,
    ServiceClass: new (
      repo: IBaseRepository<T, RepositoryConfig>,
      ...deps: any[]
    ) => S,
    ControllerClass: new (service: S, ...deps: any[]) => C,
    options?: {
      injectIntoService?: any[]
      injectIntoController?: any[]
    }
  ): { service: S; controller: C }

  createService<T extends ObjectLiteral, S extends BaseService<T>>(
    entityName: keyof RepoRegistry,
    ServiceClass: new (
      repo: IBaseRepository<T, RepositoryConfig>,
      ...deps: any[]
    ) => S,
    options?: {
      injectIntoService?: any[]
    }
  ): S
}
