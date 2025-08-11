import express from 'express'
import { UserContoller } from '../controllers/auth.controller'

const router = express.Router()
const userController = new UserContoller()

router.post('/login', userController.login)
router.get('/logout', userController.logout)

router.post('/signup', userController.singup)
router.patch('/confirm-signup/:token', userController.confirmSignupToken)

router.post('/forget-password', userController.forgetPassword)
router.patch('/reset-password/:token', userController.resetPassword)

router.use(userController.authProtect)

router.get('/refresh-token', userController.refreshAccessToken)
router.patch(
  '/update-password',
  userController.checkRequirePasswordFields,
  userController.updatePassword
)

export default router
