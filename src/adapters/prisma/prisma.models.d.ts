import {
  Author,
  AuthorManga,
  Bookmark,
  Category,
  CategoryManga,
  Chapter,
  Comictype,
  CommentImage,
  Comment,
  Favorite,
  Manga,
  Page,
  Permission,
  PermissionRole,
  Post,
  Rating,
  Reaction,
  Role,
  Status,
  User
} from '../../../prisma/generated/prisma/client'

type PrismaGenericModel =
  | Author
  | AuthorManga
  | Bookmark
  | Category
  | CategoryManga
  | Chapter
  | Comictype
  | Comment
  | CommentImage
  | Favorite
  | Manga
  | Page
  | Permission
  | PermissionRole
  | Post
  | Rating
  | Reaction
  | Role
  | Status
  | User
