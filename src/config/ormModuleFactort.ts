import { DataSource } from 'typeorm'
import { TypeOrmModule } from '../adapters/typeorm/TypeOrmModule.class'
import { OrmModule } from '../core/ports/OrmModule'

export interface OrmEquivalentMap {
  TypeORM: DataSource
}
export type OrmNames = keyof OrmEquivalentMap
export const ORM_NAMES = ['TypeORM'] as const // ['TypeORM', 'Drizzle', 'Prisma']

export type OrmEquivalent<T extends keyof OrmEquivalentMap> =
  OrmEquivalentMap[T]

export class OrmModuleFactory {
  static getModule<T extends OrmNames>(
    ormName: T,
    environment: 'production' | 'development' | 'test' | 'e2e' = 'production'
  ): OrmModule<OrmEquivalent<T>> {
    switch (ormName) {
      case 'TypeORM':
        return TypeOrmModule.create(environment)
      default:
        throw new Error(`the type must be one of these ${ORM_NAMES.join(', ')}`)
    }
  }
}
