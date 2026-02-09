import { Repository } from 'typeorm'
import { IBaseRepository, RepositoryConfig } from './BaseRepository'

export interface RepoRegistry {
  Author: IBaseRepository<any, RepositoryConfig>
  Manga: IBaseRepository<any, RepositoryConfig>
  Chapter: IBaseRepository<any, RepositoryConfig>
  Page: IBaseRepository<any, RepositoryConfig>
  Category: IBaseRepository<any, RepositoryConfig>
  Permission: IBaseRepository<any, RepositoryConfig>
  Role: IBaseRepository<any, RepositoryConfig>
  PermissionRole: IBaseRepository<any, RepositoryConfig>
  Comictype: IBaseRepository<any, RepositoryConfig>
  Comment: IBaseRepository<any, RepositoryConfig>
  Reaction: IBaseRepository<any, RepositoryConfig>
  CommentImage: IBaseRepository<any, RepositoryConfig>
  Post: IBaseRepository<any, RepositoryConfig>
  Bookmark: IBaseRepository<any, RepositoryConfig>
  Favorite: IBaseRepository<any, RepositoryConfig>
  Rating: IBaseRepository<any, RepositoryConfig>
  User: IBaseRepository<any, RepositoryConfig>
}
