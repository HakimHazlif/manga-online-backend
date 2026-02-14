import { OrmNames } from '../factory/ormModuleFactory'
import { RepositoryConfig } from './BaseRepository'
import { TransactionManager } from './transactionManger'

export interface OrmModule<DataSourceEquivalent> {
  getDataSource(): DataSourceEquivalent

  sqlQuery(query: string, parameters?: any[]): Promise<any>

  getTransactionManager(): TransactionManager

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
  ): {
    repository: IBaseRepository<T, RepositoryConfig>
    service: S
    controller: C
  }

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
