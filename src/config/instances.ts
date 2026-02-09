import { AuthController } from '../controllers/auth.controller'
import { UserController } from '../features/user/user.controller'
import { AuthService } from '../services/auth.service'
import { UserService } from '../features/user/user.service'
import { Mail } from '../utils/mail/Mail'
import { Password } from '../utils/auth/Password'
import { Token } from '../utils/auth/Token'
import { Config } from './config'
import { OAuthController } from '../controllers/oauth.controller'
import { GoogleOAuthProvider } from '../utils/oauth/GoogleOAuthProvider'
import { AvatarUploader } from '../utils/imageUploaders/AvatarUploader'
import { XOAuthProvider } from '../utils/oauth/XOAuthProvider'
import { CommentImageUploader } from '../utils/imageUploaders/CommentImageUploader'

// utils
export const passwordController = new Password()
export const tokenController = new Token()
export const emailController = Mail.getInstance()
export const configController = Config.getInstance()
export const avatarUploader = new AvatarUploader()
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
