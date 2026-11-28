import { RepoRegistry } from '../../core/ports/RepoRegistry'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import { LayerComposer } from '../../core/ports/LayerComposer'
import { BaseService } from '../../core/services/base.service'
import { BaseController } from '../../core/controllers/base.controller'
import { IUserComposer, UserComposer } from '../../core/factory/userComposer'
import { Password } from '../../features/user/auth/utils/Password'
import { Token } from '../../features/user/auth/utils/Token'
import { IUser } from '../../features/user/user.interface'
import { PrismaRepositoryAdapter } from './prisma.repository.adapter'
import { PrismaManager } from './prisma.manager'
import { prismaSelectors } from './selectors/selectors'
import { IRating } from '../../features/rating/rating.interface'

/**
 * PrismaComposer
 * ---------------
 * Implements the real `LayerComposer` port (layerComposer.d.ts):
 *
 *   createModule<T extends ObjectLiteral, S extends BaseService<T>, C extends BaseController<T, S>>(...)
 *   createService<T extends ObjectLiteral, S extends BaseService<T>>(...)
 *   createUserComposer(password, token): IUserComposer
 *
 * Mirrors `TypeOrmComposer`'s role in `OrmModuleFactory`
 * (`composer.initializeRepoRegistry([...])`, `composer.createModule(...)`,
 * `composer.createService(...)`).
 *
 * KEY DIFFERENCE FROM TypeOrmComposer:
 * TypeORM needs actual `@Entity` classes registered against a
 * `DataSource`. Prisma's model delegates already exist on the generated
 * client — nothing to "register" beyond picking the right camelCase
 * model name per feature. `initializeRepoRegistry` (an extra method,
 * NOT part of `LayerComposer` — the interface only requires
 * `createModule`/`createService`/`createUserComposer`) therefore takes
 * `RepoRegistry` keys rather than entity classes.
 *
 * ⚠️ `createUserComposer` IS A GUESS. `UserComposer`'s actual constructor
 * signature was never shared — only its import path, via layerComposer.d.ts.
 * I've assumed it mirrors the same `(repository, ...deps)` injection
 * pattern `createModule` uses elsewhere: `new UserComposer(userRepository,
 * password, token)`. If `TypeOrmComposer`'s real `createUserComposer`
 * implementation does something different (e.g. constructs `AuthService`/
 * `UserService`/`UserController`/OAuth providers itself and passes THOSE
 * into `UserComposer`, rather than a bare repository), this needs to be
 * corrected to match — please share `TypeOrmComposer.ts`'s implementation
 * of this method so I can align exactly rather than guess twice.
 */
export class PrismaComposer implements LayerComposer {
  private readonly repoRegistry: Partial<
    Record<keyof RepoRegistry, IBaseRepository<any>>
  > = {}

  constructor(
    private readonly prismaManager: PrismaManager = PrismaManager.getInstance()
  ) {}

  /**
   * Builds one `PrismaRepositoryAdapter` per entry and stores it in the
   * internal registry, keyed the same way `RepoRegistry` is elsewhere.
   * NOT part of `LayerComposer` — an adapter-specific setup step called
   * once in `OrmModuleFactory` before `composer` is returned/widened to
   * the `LayerComposer` interface type.
   *
   * @param entries - Either a bare registry key (Prisma model name
   *   derived as lowerCamelCase of the key, e.g. `'Chapter'` -> `chapter`),
   *   or a `[key, modelName]` tuple to override that derivation when the
   *   schema's actual model name diverges from the registry key.
   */
  initializeRepoRegistry(
    entries: (keyof RepoRegistry | [keyof RepoRegistry, string])[]
  ): void {
    for (const entry of entries) {
      const [key, modelName] = Array.isArray(entry)
        ? entry
        : [entry, this.deriveModelName(entry as string)]

      this.repoRegistry[key] = new PrismaRepositoryAdapter(
        modelName,
        this.prismaManager,
        prismaSelectors
      )
    }
  }

  /**
   * Instantiates repository -> service -> controller, following the
   * injection order documented in add-feature.md.
   */
  createModule<
    T extends ObjectLiteral,
    S extends BaseService<T>,
    C extends BaseController<T, S>
  >(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: IBaseRepository<T>, ...deps: any[]) => S,
    ControllerClass: new (service: S, ...deps: any[]) => C,
    options?: {
      injectIntoService?: any[]
      injectIntoController?: any[]
    }
  ): {
    repository: IBaseRepository<T>
    service: S
    controller: C
  } {
    const repository = this.getRepository<T>(entityName)

    const service = new ServiceClass(
      repository,
      ...(options?.injectIntoService ?? [])
    )

    const controller = new ControllerClass(
      service,
      ...(options?.injectIntoController ?? [])
    )

    return { repository, service, controller }
  }

  /**
   * Instantiates repository -> service and returns the service directly
   * (per the `LayerComposer` contract) — for features with no
   * Controller (see the `CommentImageService` example in add-feature.md).
   */
  createService<T extends ObjectLiteral, S extends BaseService<T>>(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: IBaseRepository<T>, ...deps: any[]) => S,
    options?: {
      injectIntoService?: any[]
    }
  ): S {
    const repository = this.getRepository<T>(entityName)
    return new ServiceClass(repository, ...(options?.injectIntoService ?? []))
  }

  /**
   * ⚠️ See the class-level warning above — this implementation is a
   * best-effort guess at `UserComposer`'s constructor shape, not a
   * confirmed one.
   */
  createUserComposer(password: Password, token: Token): IUserComposer {
    const userRepository = this.getRepository<IUser>('User')
    const ratingRepository = this.getRepository<IRating>('Rating')
    return new UserComposer(userRepository, password, token, ratingRepository)
  }

  /**
   * Looks up an already-initialized repository. Throws rather than
   * returning `undefined` — reaching `createModule`/`createService` for
   * a key that was never registered is a wiring mistake, not a valid
   * runtime state worth failing silently on.
   */
  getRepository<T>(key: keyof RepoRegistry): IBaseRepository<T> {
    const repository = this.repoRegistry[key]
    if (!repository) {
      throw new Error(
        `PrismaComposer: no repository registered for "${String(key)}". ` +
          `Did you forget to add it to initializeRepoRegistry(...)?`
      )
    }
    return repository
  }

  /**
   * PascalCase registry key -> Prisma's default lowerCamelCase model
   * naming convention (`Chapter` -> `chapter`). Override via the tuple
   * form of `initializeRepoRegistry` whenever this doesn't match.
   */
  private deriveModelName(key: string): string {
    return key.charAt(0).toLowerCase() + key.slice(1)
  }
}
