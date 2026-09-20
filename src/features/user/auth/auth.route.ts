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

const router = express.Router()

router.post('/login', authController.login)
router.get('/logout', authController.logout)

router.post(
  '/signup',
  validateBodyDto(CreateUserDto),
  roleController.getRoleIdOf('User'),
  authController.singup
)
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
