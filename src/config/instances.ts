import { AuthController } from '../features/user/auth/auth.controller'
import { UserController } from '../features/user/user.controller'
import { AuthService } from '../features/user/auth/auth.service'
import { UserService } from '../features/user/user.service'
import { Mail } from '../utils/mail/Mail'
import { Password } from '../features/user/auth/utils/Password'
import { Token } from '../features/user/auth/utils/Token'
import { Config } from './config'
import { OAuthController } from '../features/user/oauth/oauth.controller'
import { GoogleOAuthProvider } from '../features/user/oauth/providers/GoogleOAuthProvider'
import { AvatarUploader } from '../utils/imageUploaders/AvatarUploader'
import { XOAuthProvider } from '../features/user/oauth/providers/XOAuthProvider'
import { CommentImageUploader } from '../utils/imageUploaders/CommentImageUploader'

// utils
export const passwordController = new Password()
export const tokenController = new Token()
export const emailController = Mail.getInstance()
export const configController = Config.getInstance()
export const avatarUploader = new AvatarUploader()
export const commentImageUploader = new CommentImageUploader()

// services

// contollers
