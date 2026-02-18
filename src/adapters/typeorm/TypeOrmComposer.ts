import { BaseController } from '../../core/controllers/base.controller'
import { IUserComposer, UserComposer } from '../../core/factory/userComposer'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { LayerComposer } from '../../core/ports/LayerComposer'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import { RepoRegistry } from '../../core/ports/RepoRegistry'
import { TypeOrmEntity } from '../../core/ports/typeOrmEntity'
import { BaseService } from '../../core/services/base.service'
import { IAuthor } from '../../features/author/author.interface'
import { IBookmark } from '../../features/bookmark/bookmark.interface'
import { ICategory } from '../../features/category/category.interface'
import { IChapter } from '../../features/chapter/chapter.interface'
import { IPage } from '../../features/chapter/page/page.interface'
import { IComictype } from '../../features/comictype/comictype.interface'
import { IComment } from '../../features/comment/comment.interface'
import { ICommentImage } from '../../features/comment/commentImage.interface'
import { IFavorite } from '../../features/favorite/favorite.interface'
import { IManga } from '../../features/manga/manga.interface'
import { IPermission } from '../../features/permission/permission.interface'
import { IPermissionRole } from '../../features/permission/permissionRole/permissionRole.interface'
import { IRole } from '../../features/permission/role/role.interface'
import { IPost } from '../../features/post/post.interface'
import { IRating } from '../../features/rating/rating.interface'
import { IReaction } from '../../features/reaction/reaction.interface'
import { Password } from '../../features/user/auth/utils/Password'
import { Token } from '../../features/user/auth/utils/Token'
import { IUser } from '../../features/user/user.interface'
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
    ServiceClass: new (
      repo: IBaseRepository<TypeOrmEntity>,
      ...deps: any[]
    ) => S,
    ControllerClass: new (service: S, ...deps: any[]) => C,
    {
      injectIntoService = [],
      injectIntoController = []
    }: {
      injectIntoService?: any[]
      injectIntoController?: any[]
    } = {}
  ): {
    repository: IBaseRepository<TypeOrmEntity>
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
    ServiceClass: new (
      repo: IBaseRepository<TypeOrmEntity>,
      ...deps: any[]
    ) => S,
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
