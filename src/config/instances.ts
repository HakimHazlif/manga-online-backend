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
import { Config } from './config'
import { OAuthController } from '../controllers/oauth.controller'
import { GoogleOAuthProvider } from '../utils/googleOAuth.class'
import { XOAuthProvider } from '../utils/xOAuth.class'
import { BookmarkService } from '../services/bookmark.service'
import { BookmarkController } from '../controllers/bookmark.controller'
import { FavoriteService } from '../services/favorite.service'
import { FavoriteController } from '../controllers/favorite.controller'
import { RatingService } from '../services/rating.service'
import { RatingController } from '../controllers/rating.controller'
import { CommentImageService } from '../services/commentImage.service'
import { Avatar, CommentImageUploader } from '../utils/ImageUploader.class'
import { ReactionService } from '../services/reaction.service'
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
export const authorService = new AuthorService()
export const mangaService = new MangaService()
export const chapterService = new ChapterService()
export const pageService = new PageService()
export const categoryService = new CategoryService()
export const permissionsService = new PermissionsService()
export const rolesService = new RolesService()
export const permissionRoleService = new PermissionRoleService()
export const comictypeService = new ComictypeService()
export const commentService = new CommentService()
export const reactionService = new ReactionService()
export const commentImageService = new CommentImageService()
export const postService = new PostService()
export const bookmarkService = new BookmarkService()
export const favoriteService = new FavoriteService()
export const ratingService = new RatingService()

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
export const authorController = new AuthorController(authorService)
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
