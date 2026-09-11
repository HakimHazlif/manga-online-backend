import { DataSource, EntityTarget, ObjectLiteral } from 'typeorm'
import { TypeOrmDataSourceConfig } from './config/DataSourceConfig'
import { TypeOrmDataSourceManager } from './typeOrmDataSourceManager'
import { OrmModule } from '../../core/ports/OrmModule'
import { EnvironmentNames } from '../../core/ports/environmentNames'
import { TransactionManager } from '../../core/ports/transaction'
import { PrismaTransactionManager } from './typeOrmTransactionManager'

// import { TransactionManager } from '../../core/ports/transactionManger'

export class TypeOrmModule implements OrmModule<DataSource> {
  private static instance: TypeOrmModule
  private readonly dataSourceManager: TypeOrmDataSourceManager

  private constructor() {
    this.dataSourceManager = TypeOrmDataSourceManager.getInstance()

    if (!this.dataSourceManager.isReady()) {
      throw new Error(
        'DataSource must be initialized before creating TypOrmModule'
      )
    }
  }

  static create(environment: EnvironmentNames): TypeOrmModule {
    const dataSourceManager = TypeOrmDataSourceManager.getInstance()

    if (!dataSourceManager.isReady()) {
      const config = TypeOrmDataSourceConfig.getConfig(environment)

      dataSourceManager.initialize(config)
    }

    if (!this.instance) this.instance = new TypeOrmModule()

    return this.instance
  }

  public getDataSource(): DataSource {
    return this.dataSourceManager.getDataSource()
  }

  public async sqlQuery(query: string, parameters?: any[]): Promise<any> {
    return await this.getDataSource().query(query, parameters)
  }

  getTransactionManager(): TransactionManager {
    return new PrismaTransactionManager()
  }

  public async close(): Promise<void> {
    await this.dataSourceManager.close()
  }

  // public getTransactionManager(): TransactionManager {
  //   const dataSource = this.getDataSource()

  //   return {
  //     runInTransaction: async <T>(
  //       work: (repos: RepoRegistry) => Promise<T>
  //     ): Promise<T> => {
  //       return dataSource.transaction(async (entityMangaer) => {
  //         // const txRepos: RepoRegistry = {
  //         //   Author: entityMangaer.getRepository(Author),
  //         //   Manga: entityMangaer.getRepository(Manga),
  //         //   Chapter: entityMangaer.getRepository(Chapter),
  //         //   Page: entityMangaer.getRepository(Page),
  //         //   Category: entityMangaer.getRepository(Category),
  //         //   Permission: entityMangaer.getRepository(Permission),
  //         //   Role: entityMangaer.getRepository(Role),
  //         //   PermissionRole: entityMangaer.getRepository(PermissionRole),
  //         //   Comictype: entityMangaer.getRepository(Comictype),
  //         //   Comment: entityMangaer.getRepository(Comment),
  //         //   Reaction: entityMangaer.getRepository(Reaction),
  //         //   CommentImage: entityMangaer.getRepository(CommentImage),
  //         //   Post: entityMangaer.getRepository(Post),
  //         //   Bookmark: entityMangaer.getRepository(Bookmark),
  //         //   Favorite: entityMangaer.getRepository(Favorite),
  //         //   Rating: entityMangaer.getRepository(Rating),
  //         //   User: entityMangaer.getRepository(User)
  //         // }
  //         return await work(this.repoRegistry)
  //       })
  //     }
  //   }
  // }
}
