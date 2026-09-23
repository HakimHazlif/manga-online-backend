import { Mail } from '../utils/mail/Mail'
import { Password } from '../features/user/auth/utils/Password'
import { Token } from '../features/user/auth/utils/Token'
import { Config } from './config'
import { AvatarUploader } from '../utils/imageUploaders/AvatarUploader'
import { CommentImageUploader } from '../utils/imageUploaders/CommentImageUploader'
import { mailQueue } from '../queue/mail.queue'

// utils
export const passwordController = new Password()
export const tokenController = new Token()
export const emailController = Mail.getInstance()
export const configController = Config.getInstance()
export const avatarUploader = new AvatarUploader()
export const commentImageUploader = new CommentImageUploader()
export { mailQueue }