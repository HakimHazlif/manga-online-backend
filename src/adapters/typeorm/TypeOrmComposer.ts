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

export type TBaseRepository = RepoRegistry[keyof RepoRegistry]

export class TypeOrmComposer implements LayerComposer {
  //
  private readonly repoRegistry = new Map<string, TBaseRepository>()
  private readonly repoIdentifiers = new Map<string, Symbol>()
  // private readonly repoRegistry: RepoRegistry

  public initializeRepoRegistry<T extends ObjectLiteral>(
    entities: EntityTarget<T>[]
  ): void {
    entities.forEach((entity) => {
      const entityName =
        typeof entity === 'function' ? entity.name : String(entity)
      const repoSymbol = Symbol(entityName)

      this.repoIdentifiers.set(entityName, repoSymbol)
      this.repoRegistry.set(
        entityName,
        new TypeOrmRepositoryAdapter(entity, repoSymbol)
      )
    })
  }

  public createModule = <
    T extends ObjectLiteral,
    S extends BaseService<T>,
    C extends BaseController<T, S>
  >(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: IBaseRepository<T>, ...deps: any[]) => S,
    ControllerClass: new (service: S, ...deps: any[]) => C,
    {
      injectIntoService = [],
      injectIntoController = []
    }: {
      injectIntoService?: any[]
      injectIntoController?: any[]
    } = {}
  ): {
    repository: IBaseRepository<T>
    service: S
    controller: C
  } => {
    const repository = this.validateRepository<T>(entityName)

    const service = new ServiceClass(repository, ...(injectIntoService || []))
    const controller = new ControllerClass(
      service,
      ...(injectIntoController || [])
    )

    return { repository, service, controller }
  }

  public getRepository<T>(key: keyof RepoRegistry): IBaseRepository<T> {
    const repository = this.validateRepository<T>(key)

    if (!repository) {
      throw new Error(
        `PrismaComposer: no repository registered for "${String(key)}". ` +
          `Did you forget to add it to initializeRepoRegistry(...)?`
      )
    }
    return repository
  }

  public createService = <T extends ObjectLiteral, S extends BaseService<T>>(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: IBaseRepository<T>, ...deps: any[]) => S,
    {
      injectIntoService = []
    }: {
      injectIntoService?: any[]
    } = {}
  ): S => {
    const repository = this.validateRepository<T>(entityName)

    const service = new ServiceClass(repository, ...(injectIntoService || []))

    return service
  }

  createUserComposer(password: Password, token: Token): IUserComposer {
    const repository = this.validateRepository<User>('User')

    return new UserComposer(repository, password, token)
  }

  private validateRepository<T>(
    entityName: keyof RepoRegistry
  ): IBaseRepository<T> {
    const repository = this.repoRegistry.get(entityName) as
      IBaseRepository<T> | null | undefined
    const repositoryId = this.repoIdentifiers.get(entityName)

    if (!repository)
      throw new Error(
        `Call createRepoRegistry() first that necessarily contains '${entityName}' entity.`
      )

    if (repository.REPOSITORY_ID !== repositoryId) {
      throw new Error(
        'User repository does not implement the appropriate IBaseRepository'
      )
    }

    return repository
  }
}
