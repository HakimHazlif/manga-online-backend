import {
  AuthorMangaModel,
  AuthorModel,
  BookmarkModel,
  CategoryMangaModel,
  CategoryModel,
  ChapterModel,
  ComictypeModel,
  CommentImageModel,
  CommentModel,
  FavoriteModel,
  MangaModel,
  PageModel,
  PermissionModel,
  PermissionRoleModel,
  PostModel,
  RatingModel,
  ReactionModel,
  RoleModel,
  StatusModel,
  UserModel
} from '../../../prisma/generated/prisma/models'

type GenericModel =
  | AuthorModel
  | AuthorMangaModel
  | BookmarkModel
  | CategoryModel
  | CategoryMangaModel
  | ChapterModel
  | ComictypeModel
  | CommentModel
  | CommentImageModel
  | FavoriteModel
  | MangaModel
  | PageModel
  | PermissionModel
  | PermissionRoleModel
  | PostModel
  | RatingModel
  | ReactionModel
  | RoleModel
  | StatusModel
  | UserModel
