import express from 'express'
import { CreateUserDto } from '../dto/create-user.dto'
import { PasswordForgetDto } from '../dto/forget-password.dto'
import { PasswordResetDto } from '../dto/reset-password.dto'
import { UpdatePasswordDto } from '../dto/update-password.dto'
import { UpdateUsernameDto } from '../dto/update-username.dto'
import { UpdateEmailDto } from '../dto/update-email.dto'
import { validateBodyDto } from '../../../middlewares/requests/validateBodyDto.middleware'
import { authController } from './auth.module'
import { roleController } from '../../permission/role/role.module'
import { RateLimiter } from '../../../utils/rateLimiter'
import { invokeRateLimiter } from '../../../middlewares/protect/invokeRateLimiter.middleware'
import { getGuestIpAddress } from '../../../middlewares/queries/getGuestIpAddress.middleware'

const router = express.Router()

// TODO: apply the rate limit for vital APIs, not only with auth
const rateLimiter = new RateLimiter()
const signupLimiter = rateLimiter.rateLimit({ window: 60 * 60, max: 5 })
const loginLimiter = rateLimiter.rateLimit({ window: 15 * 60, max: 10 })
const passwordResetLimiter = rateLimiter.rateLimit({ window: 60 * 60, max: 3 })

router.post(
  '/login',
  getGuestIpAddress,
  invokeRateLimiter(loginLimiter),
  authController.login
)

router.get('/refresh', authController.refreshToken)

router.post(
  '/signup',
  invokeRateLimiter(signupLimiter),
  validateBodyDto(CreateUserDto),
  roleController.getRoleIdOf('User'),
  authController.singup
)
router.patch(
  '/confirm-signup/:token',
  authController.verifyToken('signup-verification'),
  authController.confirmSignup
)
router.patch(
  '/confirm-update-email/:token',
  authController.verifyToken('update-email-verification'),
  authController.confirmUpdateEamil
)

router.post('/resend-verification', authController.resendVerification)

router.post(
  '/password-forget',
  invokeRateLimiter(passwordResetLimiter),
  validateBodyDto(PasswordForgetDto),
  authController.passwordForget
)
router.patch(
  '/password-reset/:token',
  validateBodyDto(PasswordResetDto),
  authController.resetPassword
)

router.use(authController.authProtect)

router.get('/logout', authController.logout)

router.patch(
  '/update-password',
  validateBodyDto(UpdatePasswordDto),
  invokeRateLimiter(passwordResetLimiter),
  authController.verifyPassword,
  authController.updatePassword
)
router.patch(
  '/update-username',
  validateBodyDto(UpdateUsernameDto),
  invokeRateLimiter(passwordResetLimiter),
  authController.verifyPassword,
  authController.updateUsername
)
router.patch(
  '/update-email',
  validateBodyDto(UpdateEmailDto),
  invokeRateLimiter(passwordResetLimiter),
  authController.verifyPassword,
  authController.sendUpdateEmailToken
)

export default router
