import express from 'express'
import { authController } from '../config/instances'
import { CreateUserDto } from '../features/user/dto/create-user.dto'
import { PasswordForgetDto } from '../features/user/dto/forget-password.dto'
import { PasswordResetDto } from '../features/user/dto/reset-password.dto'
import { UpdatePasswordDto } from '../features/user/dto/update-password.dto'
import { UpdateUsernameDto } from '../features/user/dto/update-username.dto'
import { UpdateEmailDto } from '../features/user/dto/update-email.dto'
import { validateBodyDto } from '../middlewares/requests/validateBodyDto.middleware'

const router = express.Router()

router.post('/login', authController.login)
router.get('/logout', authController.logout)

router.post('/signup', validateBodyDto(CreateUserDto), authController.singup)
router.patch(
  '/confirm-signup/:token',
  authController.verifySendedToken,
  authController.confirmSignup
)

router.post('/resend-token', authController.resendToken)

router.post(
  '/password-forget',
  validateBodyDto(PasswordForgetDto),
  authController.passwordForget
)
router.patch(
  '/password-reset/:token',
  validateBodyDto(PasswordResetDto),
  authController.resetPassword
)

router.use(authController.authProtect)

router.patch(
  '/update-password',
  validateBodyDto(UpdatePasswordDto),
  authController.verifyPassword,
  authController.updatePassword
)
router.patch(
  '/update-username',
  validateBodyDto(UpdateUsernameDto),
  authController.verifyPassword,
  authController.updateUsername
)
router.patch(
  '/update-email',
  validateBodyDto(UpdateEmailDto),
  authController.verifyPassword,
  authController.sendUpdateEmailToken
)
router.patch(
  '/confirm-update-email/:token',
  authController.verifySendedToken,
  authController.confirmUpdateEamil
)

export default router
