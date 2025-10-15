import express from 'express'
import { authController } from '../config/instances'
import { validateBodyDto } from '../middlewares/request.middleware'
import { CreateUserDto } from '../dtos/user/create-user.dto'
import { PasswordForgetDto } from '../dtos/user/forget-password.dto'
import { PasswordResetDto } from '../dtos/user/reset-password.dto'
import { UpdatePasswordDto } from '../dtos/user/update-password.dto'
import { UpdateUsernameDto } from '../dtos/user/update-username.dto'
import { UpdateEmailDto } from '../dtos/user/update-email.dto'

const router = express.Router()

router.post('/login', authController.login)
router.get('/logout', authController.logout)

router.post('/signup', validateBodyDto(CreateUserDto), authController.singup)
router.patch(
  '/confirm-signup/:token',
  authController.verifySendedToken,
  authController.confirmSignup
)

router.get('/google/url', authController.getGoogleAuthUrl)
router.post('/google/callback', authController.handleGoogleCallback)
router.post('/link/google', authController.linkGoogleAccount)

router.get('/x/url', authController.getXAuthUrl)
router.post('/x/callback', authController.handleXCallback)
router.post('/link/x', authController.linkXAccount)

router.delete('/unlink/:provider', authController.unlinkOAuthAccount)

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
  authController.sendUpdateEmailToken
)
router.patch(
  '/confirm-update-email/:token',
  authController.verifySendedToken,
  authController.confirmUpdateEamil
)

router.post('/resend-token', authController.resendToken)

export default router
