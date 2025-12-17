import { AuthController } from '../controllers/auth.controller'
import { AuthorController } from '../controllers/author.controller'
import { CategoryController } from '../controllers/category.controller'
import { ChapterController } from '../controllers/chapter.controller'
import { ComictypeController } from '../controllers/comictype.controller'
import { CommentController } from '../controllers/comment.controller'
import { MangaController } from '../controllers/manga.controller'
import { PageContoller } from '../controllers/page.controller'
import { PermissionRoleController } from '../controllers/permissionRole.controller'
import { PermissionController } from '../controllers/permissions.controller'
import { PostController } from '../controllers/post.controller'
import { RolesController } from '../controllers/role.controller'
import { UserController } from '../controllers/user.controller'
import { Author } from '../entities/author.entity'
import { Category } from '../entities/category.entity'
import { Chapter } from '../entities/chapter.entity'
import { Comictype } from '../entities/comictype.entity'
import { Comment } from '../entities/comment.entity'
import { Manga } from '../entities/manga.entity'
import { Page } from '../entities/page.entity'
import { PermissionRole } from '../entities/permissionRole.entity'
import { Permissions } from '../entities/permissions.entity'
import { Post } from '../entities/post.entity'
import { Roles } from '../entities/roles.entity'
import { User } from '../entities/users.entity'
import { AuthService } from '../services/auth.service'
import { AuthorService } from '../services/author.service'
import { CategoryService } from '../services/category.service'
import { ChapterService } from '../services/chapter.service'
import { ComictypeService } from '../services/comictype.service'
import { CommentService } from '../services/comment.service'
import { MangaService } from '../services/manga.service'
import { PageService } from '../services/page.service'
import { PermissionRoleService } from '../services/permissionRole.service'
import { PermissionsService } from '../services/permissions.service'
import { PostService } from '../services/post.service'
import { RolesService } from '../services/role.service'
import { UserService } from '../services/user.service'
import { Mail } from '../utils/email.class'
import { Password } from '../utils/password.class'
import { Token } from '../utils/token.class'
import AppDataSource from './db'
import { Config } from './config'
import { OAuthController } from '../controllers/oauth.controller'
import { GoogleOAuthProvider } from '../utils/googleOAuth.class'
import { XOAuthProvider } from '../utils/xOAuth.class'
import { Bookmark } from '../entities/bookmark.entity'
import { BookmarkService } from '../services/bookmark.service'
import { BookmarkController } from '../controllers/bookmark.controller'
import { Favorite } from '../entities/favorite.entity'
import { FavoriteService } from '../services/favorite.service'
import { FavoriteController } from '../controllers/favorite.controller'
import { Rating } from '../entities/rating.entity'
import { RatingService } from '../services/rating.service'
import { RatingController } from '../controllers/rating.controller'
import { CommentImage } from '../entities/commentImage.entity'
import { CommentImageService } from '../services/commentImage.service'
import { Avatar, CommentImageUploader } from '../utils/ImageUploader.class'
import { ReactionService } from '../services/reaction.service'
import { Reaction } from '../entities/reaction.entity'
import { ReactionController } from '../controllers/reaction.controller'

// utils
export const passwordController = new Password()
export const tokenController = new Token()
export const emailController = Mail.getInstance()
export const configController = Config.getInstance()
export const avatarUploader = new Avatar()
export const commentImageUploader = new CommentImageUploader()

// services
export const userService = new UserService()
export const authService = new AuthService(passwordController)
export const authorService = new AuthorService(Author)
export const mangaService = new MangaService(Manga)
export const chapterService = new ChapterService(Chapter)
export const pageService = new PageService(Page)
export const categoryService = new CategoryService(Category)
export const permissionsService = new PermissionsService(Permissions)
export const rolesService = new RolesService(Roles)
export const permissionRoleService = new PermissionRoleService(PermissionRole)
export const comictypeService = new ComictypeService(Comictype)
export const commentService = new CommentService(Comment)
export const reactionService = new ReactionService(Reaction)
export const commentImageService = new CommentImageService(CommentImage)
export const postService = new PostService(Post)
export const bookmarkService = new BookmarkService(Bookmark)
export const favoriteService = new FavoriteService(Favorite)
export const ratingService = new RatingService(Rating)

// contollers
export const authController = new AuthController(
  userService,
  authService,
  passwordController,
  tokenController
)
export const oAuthController = new OAuthController(
  new GoogleOAuthProvider(),
  new XOAuthProvider()
)
export const userController = new UserController(userService)
export const mangaController = new MangaController(mangaService)
export const authorController = new AuthorController(new AuthorService(Author))
export const chapterController = new ChapterController(
  chapterService,
  mangaService
)
export const pageController = new PageContoller(pageService)
export const categoryController = new CategoryController(categoryService)
export const permissionsController = new PermissionController(
  permissionsService
)
export const rolesController = new RolesController(rolesService)
export const permissionRoleController = new PermissionRoleController(
  permissionRoleService
)
export const comictypeController = new ComictypeController(comictypeService)
export const commentController = new CommentController(
  commentService,
  commentImageService
)
export const reactController = new ReactionController(reactionService)
export const postController = new PostController(postService)
export const bookmarkController = new BookmarkController(bookmarkService)
export const favoriteController = new FavoriteController(favoriteService)
export const ratingController = new RatingController(ratingService)
