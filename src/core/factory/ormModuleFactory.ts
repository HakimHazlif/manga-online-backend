import { DataSource } from 'typeorm'
import { TypeOrmModule } from '../../adapters/typeorm/typeOrmModule.class'
import { OrmModule } from '../ports/OrmModule'
import { EnvironmentNames } from '../ports/environmentNames'
import { LayerComposer } from '../ports/LayerComposer'
import { TypeOrmComposer } from '../../adapters/typeorm/typeOrmComposer'

export interface OrmEquivalentMap {
  TypeORM: DataSource
}
export type OrmNames = keyof OrmEquivalentMap
export const ORM_NAMES = ['TypeORM'] as const // ['TypeORM', 'Drizzle', 'Prisma', 'MongoDB']

export type OrmEquivalent<T extends keyof OrmEquivalentMap> =
  OrmEquivalentMap[T]

export class OrmModuleFactory {
  static getModule<T extends OrmNames>(
    ormName: T,
    environment: EnvironmentNames = 'production'
  ): { ormModule: OrmModule<OrmEquivalent<T>>; composer: LayerComposer } {
    switch (ormName) {
      case 'TypeORM':
        const ormModule = TypeOrmModule.create(environment)
        return {
          ormModule,
          composer: new TypeOrmComposer(ormModule)
        }
      default:
        throw new Error(`the type must be one of these ${ORM_NAMES.join(', ')}`)
    }
  }
}
