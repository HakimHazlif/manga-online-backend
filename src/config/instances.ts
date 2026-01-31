import { AuthController } from '../controllers/auth.controller'
import { UserController } from '../controllers/user.controller'
import { AuthService } from '../services/auth.service'
import { UserService } from '../services/user.service'
import { Mail } from '../utils/email.class'
import { Password } from '../utils/password.class'
import { Token } from '../utils/token.class'
import { Config } from './config'
import { OAuthController } from '../controllers/oauth.controller'
import { GoogleOAuthProvider } from '../utils/googleOAuth.class'
import { XOAuthProvider } from '../utils/xOAuth.class'
import { Avatar, CommentImageUploader } from '../utils/ImageUploader.class'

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
