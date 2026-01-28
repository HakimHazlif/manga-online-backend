import { OrmModule } from '../types/OrmModule'
import { TypeOrmModule } from '../utils/typeOrm/TypeOrmModule.class'

export class OrmModuleRefactor {
  public getModule(type: 'TypeORM'): OrmModule {
    switch (type) {
      case 'TypeORM':
        return new TypeOrmModule()
      default:
        throw new Error('the type must be TypeORM')
    }
  }
}
