import { EntityTarget } from 'typeorm'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'
import { ObjectLiteral } from '../types/base.repository'

export function createTypeOrmRepository<T extends ObjectLiteral>(
  entity: EntityTarget<T>
): TypeOrmRepositoryAdapter<T> {
  return new TypeOrmRepositoryAdapter(entity)
}
