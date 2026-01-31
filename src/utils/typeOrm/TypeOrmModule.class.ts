import 'dotenv/config'
import { DataSource, EntityTarget, ObjectLiteral } from 'typeorm'
import { IBaseRepository } from '../../types/base.repository'
import { Author } from '../../entities/author.entity'
import { Manga } from '../../entities/manga.entity'
import { Chapter } from '../../entities/chapter.entity'
import { Page } from '../../entities/page.entity'
import { Category } from '../../entities/category.entity'
import { Permissions } from '../../entities/permissions.entity'
import { Roles } from '../../entities/roles.entity'
import { PermissionRole } from '../../entities/permissionRole.entity'
import { Comictype } from '../../entities/comictype.entity'
import { Comment } from '../../entities/comment.entity'
import { Reaction } from '../../entities/reaction.entity'
import { CommentImage } from '../../entities/commentImage.entity'
import { Post } from '../../entities/post.entity'
import { Bookmark } from '../../entities/bookmark.entity'
import { Favorite } from '../../entities/favorite.entity'
import { Rating } from '../../entities/rating.entity'
import { BaseService } from '../../core/base.service'
import { BaseController } from '../../core/base.controller'
import { TypeOrmConfig } from '../../types/typeOrm.config'
import { TypeOrmRepositoryAdapter } from './TypeOrm.repository'
import { RepoRegistry } from '../../types/repoRegistry'
import { OrmModule } from '../../types/OrmModule'

export class TypeOrmModule implements OrmModule {
  private readonly repoRegistry: RepoRegistry

  constructor() {
    this.repoRegistry = {
      Author: this.createRepository(Author),
      Manga: this.createRepository(Manga),
      Chapter: this.createRepository(Chapter),
      Page: this.createRepository(Page),
      Category: this.createRepository(Category),
      Permission: this.createRepository(Permissions),
      Roles: this.createRepository(Roles),
      PermissionRole: this.createRepository(PermissionRole),
      Comictype: this.createRepository(Comictype),
      Comment: this.createRepository(Comment),
      Reaction: this.createRepository(Reaction),
      CommentImage: this.createRepository(CommentImage),
      Post: this.createRepository(Post),
      Bookmark: this.createRepository(Bookmark),
      Favorite: this.createRepository(Favorite),
      Rating: this.createRepository(Rating)
    }
  }

  private createRepository<T extends ObjectLiteral>(
    entity: EntityTarget<T>
  ): TypeOrmRepositoryAdapter<T> {
    return new TypeOrmRepositoryAdapter(entity)
  }

  public createModule = <
    T extends ObjectLiteral,
    S extends BaseService<T>,
    C extends BaseController<T, S>
  >(
    entityName: keyof RepoRegistry,
    ServiceClass: new (
      repo: IBaseRepository<T, TypeOrmConfig<T>>,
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
  ): { service: S; controller: C } => {
    const repository = this.repoRegistry[entityName]
    const service = new ServiceClass(repository, ...(injectIntoService ?? []))
    const controller = new ControllerClass(
      service,
      ...(injectIntoController ?? [])
    )

    return { service, controller }
  }

  public createService = <T extends ObjectLiteral, S extends BaseService<T>>(
    entityName: keyof RepoRegistry,
    ServiceClass: new (
      repo: IBaseRepository<T, TypeOrmConfig<T>>,
      ...deps: any[]
    ) => S,
    {
      injectIntoService = []
    }: {
      injectIntoService?: any[]
    } = {}
  ): S => {
    const repository = this.repoRegistry[entityName]
    const service = new ServiceClass(repository, ...(injectIntoService ?? []))

    return service
  }
}
