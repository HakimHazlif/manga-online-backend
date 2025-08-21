import express from 'express'

import { validePasswordFields } from '../middlewares/protect.middleware'
import { AuthController } from '../controllers/auth.controller'

const router = express.Router()
const authController = new AuthController()

router.post('/login', authController.login)
router.get('/logout', authController.logout)

router.post('/signup', authController.singup)
router.patch('/confirm-signup/:token', authController.confirmSignupToken)

router.post('/forget-password', authController.forgetPassword)
router.patch('/reset-password/:token', authController.resetPassword)

router.use(authController.authProtect)

router.get('/refresh-token', authController.refreshAccessToken)
router.patch(
  '/update-password',
  validePasswordFields,
  authController.updatePassword
)

export default router
