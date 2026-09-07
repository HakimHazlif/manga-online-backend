import {
  AuthorCountArgs,
  AuthorCreateArgs,
  AuthorDelegate,
  AuthorFindFirstArgs,
  AuthorFindManyArgs,
  AuthorMangaCountArgs,
  AuthorMangaCreateArgs,
  AuthorMangaFindFirstArgs,
  AuthorMangaFindManyArgs,
  BookmarkCountArgs,
  BookmarkCreateArgs,
  BookmarkFindFirstArgs,
  BookmarkFindManyArgs,
  CategoryCountArgs,
  CategoryCreateArgs,
  CategoryFindFirstArgs,
  CategoryFindManyArgs,
  CategoryMangaCountArgs,
  CategoryMangaCreateArgs,
  CategoryMangaFindFirstArgs,
  CategoryMangaFindManyArgs,
  ChapterCountArgs,
  ChapterCreateArgs,
  ChapterFindFirstArgs,
  ChapterFindManyArgs,
  ComictypeCountArgs,
  ComictypeCreateArgs,
  ComictypeFindFirstArgs,
  ComictypeFindManyArgs,
  CommentCountArgs,
  CommentCreateArgs,
  CommentFindFirstArgs,
  CommentFindManyArgs,
  CommentImageCountArgs,
  CommentImageCreateArgs,
  CommentImageFindFirstArgs,
  CommentImageFindManyArgs,
  FavoriteCountArgs,
  FavoriteCreateArgs,
  FavoriteFindFirstArgs,
  FavoriteFindManyArgs,
  MangaCountArgs,
  MangaCreateArgs,
  MangaFindFirstArgs,
  MangaFindManyArgs,
  PageCountArgs,
  PageCreateArgs,
  PageFindFirstArgs,
  PageFindManyArgs,
  PermissionCountArgs,
  PermissionCreateArgs,
  PermissionFindFirstArgs,
  PermissionFindManyArgs,
  PermissionRoleCountArgs,
  PermissionRoleCreateArgs,
  PermissionRoleFindFirstArgs,
  PermissionRoleFindManyArgs,
  PostCountArgs,
  PostCreateArgs,
  PostFindFirstArgs,
  PostFindManyArgs,
  RatingCountArgs,
  RatingCreateArgs,
  RatingFindFirstArgs,
  RatingFindManyArgs,
  ReactionCountArgs,
  ReactionCreateArgs,
  ReactionFindFirstArgs,
  ReactionFindManyArgs,
  RoleCountArgs,
  RoleCreateArgs,
  RoleFindFirstArgs,
  RoleFindManyArgs,
  StatusCountArgs,
  StatusCreateArgs,
  StatusFindFirstArgs,
  StatusFindManyArgs,
  UserCountArgs,
  UserCreateArgs,
  UserFindFirstArgs,
  UserFindManyArgs
} from '../../../prisma/generated/prisma/models'

export type PrismaFindManyArgs =
  | AuthorFindManyArgs
  | AuthorMangaFindManyArgs
  | BookmarkFindManyArgs
  | CategoryFindManyArgs
  | CategoryMangaFindManyArgs
  | ChapterFindManyArgs
  | ComictypeFindManyArgs
  | CommentFindManyArgs
  | CommentImageFindManyArgs
  | FavoriteFindManyArgs
  | MangaFindManyArgs
  | PageFindManyArgs
  | PermissionFindManyArgs
  | PermissionRoleFindManyArgs
  | PostFindManyArgs
  | RatingFindManyArgs
  | ReactionFindManyArgs
  | RoleFindManyArgs
  | StatusFindManyArgs
  | UserFindManyArgs

export type PrismaFindFirstArgs =
  | AuthorFindFirstArgs
  | AuthorMangaFindFirstArgs
  | BookmarkFindFirstArgs
  | CategoryFindFirstArgs
  | CategoryMangaFindFirstArgs
  | ChapterFindFirstArgs
  | ComictypeFindFirstArgs
  | CommentFindFirstArgs
  | CommentImageFindFirstArgs
  | FavoriteFindFirstArgs
  | MangaFindFirstArgs
  | PageFindFirstArgs
  | PermissionFindFirstArgs
  | PermissionRoleFindFirstArgs
  | PostFindFirstArgs
  | RatingFindFirstArgs
  | ReactionFindFirstArgs
  | RoleFindFirstArgs
  | StatusFindFirstArgs
  | UserFindFirstArgs

export type PrismaCountArgs =
  | AuthorCountArgs
  | AuthorMangaCountArgs
  | BookmarkCountArgs
  | CategoryCountArgs
  | CategoryMangaCountArgs
  | ChapterCountArgs
  | ComictypeCountArgs
  | CommentCountArgs
  | CommentImageCountArgs
  | FavoriteCountArgs
  | MangaCountArgs
  | PageCountArgs
  | PermissionCountArgs
  | PermissionRoleCountArgs
  | PostCountArgs
  | RatingCountArgs
  | ReactionCountArgs
  | RoleCountArgs
  | StatusCountArgs
  | UserCountArgs

export type PrismaCreateArgs =
  | AuthorCreateArgs
  | AuthorMangaCreateArgs
  | BookmarkCreateArgs
  | CategoryCreateArgs
  | CategoryMangaCreateArgs
  | ChapterCreateArgs
  | ComictypeCreateArgs
  | CommentCreateArgs
  | CommentImageCreateArgs
  | FavoriteCreateArgs
  | MangaCreateArgs
  | PageCreateArgs
  | PermissionCreateArgs
  | PermissionRoleCreateArgs
  | PostCreateArgs
  | RatingCreateArgs
  | ReactionCreateArgs
  | RoleCreateArgs
  | StatusCreateArgs
  | UserCreateArgs
