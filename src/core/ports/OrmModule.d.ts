import ormModule from '../../config/ormModule'
import { OrmNames } from '../factory/ormModuleFactory'
import { EnvironmentNames } from './environmentNames'
import { TransactionManager } from './transaction'

export interface OrmModule<DataSourceEquivalent = any> {
  getDataSource(): DataSourceEquivalent

  sqlQuery(query: string, parameters?: any[]): Promise<any>

  close(): Promise<void>

  getTransactionManager(): TransactionManager
}
