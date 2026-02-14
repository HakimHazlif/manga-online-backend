import {
  DataSource,
  EntityTarget,
  ObjectLiteral,
  QueryRunner,
  Transaction
} from 'typeorm'
import { TypeOrmDataSourceManager } from './DataSourceManager'
import { RepositoryAdapter } from './RepositoryAdapter'
import { TypeOrmConfig } from './config/TypeOrmConfig'
import { TypeOrmDataSourceConfig } from './config/DataSourceConfig'

import { OrmModule } from '../../core/ports/OrmModule'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { BaseService } from '../../core/services/base.service'
import { RepoRegistry } from '../../core/ports/RepoRegistry'
import { BaseController } from '../../core/controllers/base.controller'

import { Rating } from './entities/rating.entity'
import { Author } from './entities/author.entity'
import { Manga } from './entities/manga.entity'
import { Chapter } from './entities/chapter.entity'
import { Page } from './entities/page.entity'
import { Category } from './entities/category.entity'
import { Permission } from './entities/permissions.entity'
import { Role } from './entities/role.entity'
import { PermissionRole } from './entities/permissionRole.entity'
import { Comictype } from './entities/comictype.entity'
import { Comment } from './entities/comment.entity'
import { Reaction } from './entities/reaction.entity'
import { CommentImage } from './entities/commentImage.entity'
import { Post } from './entities/post.entity'
import { Bookmark } from './entities/bookmark.entity'
import { Favorite } from './entities/favorite.entity'
import { User } from './entities/users.entity'
import { TransactionManager } from '../../core/ports/transactionManger'

type TypeOrmEntity =
  | Author
  | Manga
  | Chapter
  | Page
  | Category
  | Permission
  | PermissionRole
  | Role
  | Comictype
  | Comment
  | Reaction
  | CommentImage
  | Post
  | Bookmark
  | Favorite
  | Rating
  | User

export class TypeOrmModule implements OrmModule<DataSource> {
  private readonly repoRegistry: RepoRegistry
  private readonly dataSourceManager: TypeOrmDataSourceManager

  constructor() {
    this.dataSourceManager = TypeOrmDataSourceManager.getInstance()

    if (!this.dataSourceManager.isReady()) {
      throw new Error(
        'DataSource must be initialized before creating TypOrmModule'
      )
    }

    this.repoRegistry = {
      Author: this.createRepository(Author),
      Manga: this.createRepository(Manga),
      Chapter: this.createRepository(Chapter),
      Page: this.createRepository(Page),
      Category: this.createRepository(Category),
      Permission: this.createRepository(Permission),
      Role: this.createRepository(Role),
      PermissionRole: this.createRepository(PermissionRole),
      Comictype: this.createRepository(Comictype),
      Comment: this.createRepository(Comment),
      Reaction: this.createRepository(Reaction),
      CommentImage: this.createRepository(CommentImage),
      Post: this.createRepository(Post),
      Bookmark: this.createRepository(Bookmark),
      Favorite: this.createRepository(Favorite),
      Rating: this.createRepository(Rating),
      User: this.createRepository(User)
    }
  }

  static create(
    environment: 'production' | 'development' | 'test' | 'e2e'
  ): TypeOrmModule {
    const dataSourceManager = TypeOrmDataSourceManager.getInstance()

    if (!dataSourceManager.isReady()) {
      const config = TypeOrmDataSourceConfig.getConfig(environment)

      dataSourceManager.initialize(config)
    }

    return new TypeOrmModule()
  }

  public getDataSource(): DataSource {
    return this.dataSourceManager.getDataSource()
  }

  public getTransactionManager(): TransactionManager {
    const dataSource = this.getDataSource()

    return {
      runInTransaction: async <T>(
        work: (repos: RepoRegistry) => Promise<T>
      ): Promise<T> => {
        return dataSource.transaction(async (entityMangaer) => {
          // const txRepos: RepoRegistry = {
          //   Author: entityMangaer.getRepository(Author),
          //   Manga: entityMangaer.getRepository(Manga),
          //   Chapter: entityMangaer.getRepository(Chapter),
          //   Page: entityMangaer.getRepository(Page),
          //   Category: entityMangaer.getRepository(Category),
          //   Permission: entityMangaer.getRepository(Permission),
          //   Role: entityMangaer.getRepository(Role),
          //   PermissionRole: entityMangaer.getRepository(PermissionRole),
          //   Comictype: entityMangaer.getRepository(Comictype),
          //   Comment: entityMangaer.getRepository(Comment),
          //   Reaction: entityMangaer.getRepository(Reaction),
          //   CommentImage: entityMangaer.getRepository(CommentImage),
          //   Post: entityMangaer.getRepository(Post),
          //   Bookmark: entityMangaer.getRepository(Bookmark),
          //   Favorite: entityMangaer.getRepository(Favorite),
          //   Rating: entityMangaer.getRepository(Rating),
          //   User: entityMangaer.getRepository(User)
          // }
          return await work(this.repoRegistry)
        })
      }
    }
  }

  public async sqlQuery(query: string, parameters?: any[]): Promise<any> {
    return await this.getDataSource().query(query, parameters)
  }

  private createRepository<T extends ObjectLiteral>(
    entity: EntityTarget<T>
  ): RepositoryAdapter<T> {
    return new RepositoryAdapter(entity)
  }

  public createModule = <
    T extends ObjectLiteral,
    S extends BaseService<T>,
    C extends BaseController<T, S>
  >(
    entityName: keyof RepoRegistry,
    ServiceClass: new (
      repo: IBaseRepository<TypeOrmEntity, TypeOrmConfig<TypeOrmEntity>>,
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
    repository: IBaseRepository<TypeOrmEntity, TypeOrmConfig<TypeOrmEntity>>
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
      repo: IBaseRepository<TypeOrmEntity, TypeOrmConfig<TypeOrmEntity>>,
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

  public async close(): Promise<void> {
    await this.dataSourceManager.close()
  }
}
