import { EntityTarget } from 'typeorm'
import { BaseController } from '../../core/controllers/base.controller'
import { IUserComposer, UserComposer } from '../../core/factory/userComposer'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { LayerComposer } from '../../core/ports/LayerComposer'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import { RepoRegistry } from '../../core/ports/RepoRegistry'
import { BaseService } from '../../core/services/base.service'
import { Password } from '../../features/user/auth/utils/Password'
import { Token } from '../../features/user/auth/utils/Token'
import { User } from './entities/users.entity'
import { TypeOrmRepositoryAdapter } from './typeormRepositoryAdapter'

type TBaseRepository = RepoRegistry[keyof RepoRegistry]

export class TypeOrmComposer implements LayerComposer {
  private readonly repoRegistryMap = new Map<string, TBaseRepository>()
  // private readonly repoRegistry: RepoRegistry

  public createRepoRegistry<T extends ObjectLiteral>(
    entities: EntityTarget<T>[]
  ): void {
    entities.forEach((entity) => {
      const entityName =
        typeof entity === 'function' ? entity.name : String(entity)

      this.repoRegistryMap.set(entityName, new TypeOrmRepositoryAdapter(entity))
    })
  }

  public createModule = <
    T extends ObjectLiteral,
    S extends BaseService<T>,
    C extends BaseController<T, S>
  >(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: TBaseRepository, ...deps: any[]) => S,
    ControllerClass: new (service: S, ...deps: any[]) => C,
    {
      injectIntoService = [],
      injectIntoController = []
    }: {
      injectIntoService?: any[]
      injectIntoController?: any[]
    } = {}
  ): {
    repository: TBaseRepository
    service: S
    controller: C
  } => {
    const repository = this.repoRegistryMap.get(entityName)

    if (!repository)
      throw new Error(
        'Call createRepoRegistry() first, or you have provided an entity name that does not exist in the repository registry.'
      )

    const service = new ServiceClass(repository, ...(injectIntoService || []))
    const controller = new ControllerClass(
      service,
      ...(injectIntoController || [])
    )

    return { repository, service, controller }
  }

  public createService = <T extends ObjectLiteral, S extends BaseService<T>>(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: TBaseRepository, ...deps: any[]) => S,
    {
      injectIntoService = []
    }: {
      injectIntoService?: any[]
    } = {}
  ): S => {
    const repository = this.repoRegistryMap.get(entityName)

    if (!repository)
      throw new Error(
        'Call createRepoRegistry() first, or you have provided an entity name that does not exist in the repository registry.'
      )

    const service = new ServiceClass(repository, ...(injectIntoService || []))

    return service
  }

  createUserComposer(password: Password, token: Token): IUserComposer {
    const repository = this.repoRegistryMap.get('User')

    if (!repository)
      throw new Error(
        "Call createRepoRegistry() first that necessarily contains 'User' entity. Ensure that 'User' entity implements 'IUser'"
      )

    return new UserComposer(
      repository as IBaseRepository<User>,
      password,
      token
    )
  }
}
