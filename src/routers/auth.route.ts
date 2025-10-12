import express from 'express'
import { authController } from '../config/instances'
import { validateBodyDto } from '../middlewares/request.middleware'
import { CreateUserDto } from '../dtos/user/create-user.dto'
import { ForgetPasswordDto } from '../dtos/user/forget-password.dto'
import { ResetPasswordDto } from '../dtos/user/reset-password.dto'
import { UpdatePasswordDto } from '../dtos/user/update-password.dto'
import { UpdateUsernameDto } from '../dtos/user/update-username.dto'

const router = express.Router()

router.post('/login', authController.login)
router.get('/logout', authController.logout)

router.post('/signup', validateBodyDto(CreateUserDto), authController.singup)
router.post('/resend-signup-token', authController.resendSignupToken)
router.patch('/confirm-signup/:token', authController.confirmSignupToken)

router.get('/google/url', authController.getGoogleAuthUrl)
router.post('/google/callback', authController.handleGoogleCallback)
router.post('/link/google', authController.linkGoogleAccount)

router.get('/x/url', authController.getXAuthUrl)
router.post('/x/callback', authController.handleXCallback)
router.post('/link/x', authController.linkXAccount)

router.delete('/unlink/:provider', authController.unlinkOAuthAccount)

router.post(
  '/forget-password',
  validateBodyDto(ForgetPasswordDto),
  authController.forgetPassword
)
router.patch(
  '/reset-password/:token',
  validateBodyDto(ResetPasswordDto),
  authController.resetPassword
)

router.use(authController.authProtect)

router.get('/set-user', authController.setUser)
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

export default router
