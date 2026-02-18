import { OrmModuleFactory } from '../core/factory/ormModuleFactory'
import { Config } from './config'
import { EnvironmentNames } from '../core/ports/environmentNames'

const environment = Config.getInstance().nodeEnv as EnvironmentNames

console.log('Current environment:', environment)

export const { ormModule, composer } = OrmModuleFactory.getModule(
  'TypeORM',
  environment
)
