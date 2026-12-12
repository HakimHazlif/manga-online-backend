import { Repository } from 'typeorm'
import { IBaseRepository } from './BaseRepository'
import { IAuthor } from '../../features/author/author.interface'
import { IManga } from '../../features/manga/manga.interface'
import { IChapter } from '../../features/chapter/chapter.interface'
import { ICategory } from '../../features/category/category.interface'
import { IPermission } from '../../features/permission/permission.interface'
import { IRole } from '../../features/permission/role/role.interface'
import { IPermissionRole } from '../../features/permission/permissionRole/permissionRole.interface'
import { IComictype } from '../../features/comictype/comictype.interface'
import { IComment } from '../../features/comment/comment.interface'
import { IReaction } from '../../features/comment/reaction/reaction.interface'
import { ICommentImage } from '../../features/comment/commentImage.interface'
import { IPost } from '../../features/post/post.interface'
import { IBookmark } from '../../features/bookmark/bookmark.interface'
import { IFavorite } from '../../features/favorite/favorite.interface'
import { IRating } from '../../features/rating/rating.interface'
import { IUser } from '../../features/user/user.interface'
import { IChapterComment } from '../../features/comment/chapter/chapterComment.inteface'
import { IMangaComment } from '../../features/comment/manga/mangaComment.inteface'
import { IPostComment } from '../../features/comment/post/postComment.inteface'
import { IMangaCommentImage } from '../../features/comment/manga/mangaCommentImage.interface'
import { IChapterCommentImage } from '../../features/comment/chapter/chapterCommentImage.interface'
import { IPostCommentImage } from '../../features/comment/post/postCommentImage.interface'
import { IMangaReaction } from '../../features/comment/manga/mangaReaction.interface'
import { IChapterReaction } from '../../features/comment/chapter/chapterReaction.interface'
import { IPostReaction } from '../../features/comment/post/postReaction.interface'
import { IAuthorManaga } from '../../features/category/authorManga.interface'
import { IMangaBookmark } from '../../features/bookmark/manga/mangaBookmark.interface'
import { IChapterBookmark } from '../../features/bookmark/chapter/chapterBookmark.interface'
import { IMangaFavorite } from '../../features/favorite/manga/mangaFavorite.interface'
import { IChapterFavorite } from '../../features/favorite/chapter/chapterFavorite.interface'
import { IStatus } from '../../features/status/status.interface'
import { ICategoryManga } from '../../features/category/categoryManga.interface'

export interface RepoRegistry {
  Author: IBaseRepository<IAuthor>
  Manga: IBaseRepository<IManga>
  AuthorManga: IBaseRepository<IAuthorManaga>
  Chapter: IBaseRepository<IChapter>
  Page: IBaseRepository<IPage>
  Category: IBaseRepository<ICategory>
  CategoryManga: IBaseRepository<ICategoryManga>
  Permission: IBaseRepository<IPermission>
  Role: IBaseRepository<IRole>
  PermissionRole: IBaseRepository<IPermissionRole>
  Comictype: IBaseRepository<IComictype>
  Status: IBaseRepository<IStatus>
  Comment: IBaseRepository<IComment>
  Reaction: IBaseRepository<IReaction>
  // CommentImage: IBaseRepository<ICommentImage>
  Post: IBaseRepository<IPost>
  MangaBookmark: IBaseRepository<IMangaBookmark>
  ChapterBookmark: IBaseRepository<IChapterBookmark>
  Favorite: IBaseRepository<IFavorite>
  MangaFavorite: IBaseRepository<IMangaFavorite>
  ChapterFavorite: IBaseRepository<IChapterFavorite>
  Rating: IBaseRepository<IRating>
  User: IBaseRepository<IUser>
  MangaComment: IBaseRepository<IMangaComment>
  ChapterComment: IBaseRepository<IChapterComment>
  PostComment: IBaseRepository<IPostComment>
  MangaCommentImage: IBaseRepository<IMangaCommentImage>
  ChapterCommentImage: IBaseRepository<IChapterCommentImage>
  PostCommentImage: IBaseRepository<IPostCommentImage>
  MangaReaction: IBaseRepository<IMangaReaction>
  ChapterReaction: IBaseRepository<IChapterReaction>
  PostReaction: IBaseRepository<IPostReaction>
}
