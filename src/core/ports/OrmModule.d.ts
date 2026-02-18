import ormModule from '../../config/ormModule'
import { OrmNames } from '../factory/ormModuleFactory'
import { EnvironmentNames } from './environmentNames'
import { TransactionManager } from './transactionManger'

export interface OrmModule<DataSourceEquivalent = any> {
  getDataSource(): DataSourceEquivalent

  sqlQuery(query: string, parameters?: any[]): Promise<any>

  getTransactionManager(): TransactionManager

  getRepoRegistry(): RepoRegistry

  close(): Promise<void>
}
