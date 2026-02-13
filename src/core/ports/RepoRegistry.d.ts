import { Repository } from 'typeorm'
import { IBaseRepository, RepositoryConfig } from './BaseRepository'
import { IAuthor } from '../../features/author/author.interface'
import { IManga } from '../../features/manga/manga.interface'
import { IChapter } from '../../features/chapter/chapter.interface'
import { ICategory } from '../../features/category/category.interface'
import { IPermission } from '../../features/permission/permission.interface'
import { IRole } from '../../features/permission/role/role.interface'
import { IPermissionRole } from '../../features/permission/permissionRole/permissionRole.interface'
import { IComictype } from '../../features/comictype/comictype.interface'
import { IComment } from '../../features/comment/comment.interface'
import { IReaction } from '../../features/reaction/reaction.interface'
import { ICommentImage } from '../../features/comment/commentImage.interface'
import { IPost } from '../../features/post/post.interface'
import { IBookmark } from '../../features/bookmark/bookmark.interface'
import { IFavorite } from '../../features/favorite/favorite.interface'
import { IRating } from '../../features/rating/rating.interface'
import { IUser } from '../../features/user/user.interface'

export interface RepoRegistry {
  Author: IBaseRepository<IAuthor, RepositoryConfig>
  Manga: IBaseRepository<IManga, RepositoryConfig>
  Chapter: IBaseRepository<IChapter, RepositoryConfig>
  Page: IBaseRepository<IPage, RepositoryConfig>
  Category: IBaseRepository<ICategory, RepositoryConfig>
  Permission: IBaseRepository<IPermission, RepositoryConfig>
  Role: IBaseRepository<IRole, RepositoryConfig>
  PermissionRole: IBaseRepository<IPermissionRole, RepositoryConfig>
  Comictype: IBaseRepository<IComictype, RepositoryConfig>
  Comment: IBaseRepository<IComment, RepositoryConfig>
  Reaction: IBaseRepository<IReaction, RepositoryConfig>
  CommentImage: IBaseRepository<ICommentImage, RepositoryConfig>
  Post: IBaseRepository<IPost, RepositoryConfig>
  Bookmark: IBaseRepository<IBookmark, RepositoryConfig>
  Favorite: IBaseRepository<IFavorite, RepositoryConfig>
  Rating: IBaseRepository<IRating, RepositoryConfig>
  User: IBaseRepository<IUser, RepositoryConfig>
}
