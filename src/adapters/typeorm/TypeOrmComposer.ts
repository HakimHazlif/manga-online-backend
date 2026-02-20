import { BaseController } from '../../core/controllers/base.controller'
import { IUserComposer, UserComposer } from '../../core/factory/userComposer'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { LayerComposer } from '../../core/ports/LayerComposer'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import { RepoRegistry } from '../../core/ports/RepoRegistry'
import { OrmEntity } from '../../core/ports/ormEntity'
import { BaseService } from '../../core/services/base.service'
import { Password } from '../../features/user/auth/utils/Password'
import { Token } from '../../features/user/auth/utils/Token'
import { TypeOrmModule } from './TypeOrmModule.class'

export class TypeOrmComposer implements LayerComposer {
  private readonly repoRegistry: RepoRegistry

  constructor(ormModule: TypeOrmModule) {
    this.repoRegistry = ormModule.getRepoRegistry()
  }

  public createModule = <
    T extends ObjectLiteral,
    S extends BaseService<T>,
    C extends BaseController<T, S>
  >(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: IBaseRepository<OrmEntity>, ...deps: any[]) => S,
    ControllerClass: new (service: S, ...deps: any[]) => C,
    {
      injectIntoService = [],
      injectIntoController = []
    }: {
      injectIntoService?: any[]
      injectIntoController?: any[]
    } = {}
  ): {
    repository: IBaseRepository<OrmEntity>
    service: S
    controller: C
  } => {
    const repository = this.repoRegistry[entityName]
    const service = new ServiceClass(repository, ...(injectIntoService || []))
    const controller = new ControllerClass(
      service,
      ...(injectIntoController || [])
    )

    return { repository, service, controller }
  }

  public createService = <T extends ObjectLiteral, S extends BaseService<T>>(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: IBaseRepository<OrmEntity>, ...deps: any[]) => S,
    {
      injectIntoService = []
    }: {
      injectIntoService?: any[]
    } = {}
  ): S => {
    const repository = this.repoRegistry[entityName]
    const service = new ServiceClass(repository, ...(injectIntoService || []))

    return service
  }

  createUserComposer(password: Password, token: Token): IUserComposer {
    return new UserComposer(this.repoRegistry.User, password, token)
  }
}
