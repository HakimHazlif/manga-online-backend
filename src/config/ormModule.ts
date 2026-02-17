import { DataSource } from 'typeorm'
import { OrmModuleFactory } from '../core/factory/ormModuleFactory'
import { Config } from './config'
import { EnvironmentNames } from '../core/ports/environmentNames'

const environment = Config.getInstance().nodeEnv as EnvironmentNames

console.log('Current environment:', environment)

const ormModule = OrmModuleFactory.getModule('TypeORM', environment)

export default ormModule
