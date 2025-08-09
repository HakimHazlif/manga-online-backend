import express from 'express'
import {
  confirmSignupToken,
  forgetPassword,
  login,
  logout,
  refreshAccessToken,
  resetPassword,
  updatePassword,
  UserContoller
} from '../controllers/auth.controller'
import { authProtect } from '../middlewares/protect.middleware'

const router = express.Router()
const userController = new UserContoller()

router.post('/login', login)
router.get('/logout', logout)

router.post('/signup', userController.singup)
router.patch('/confirm-signup/:token', confirmSignupToken)

router.post('/forget-password', forgetPassword)
router.patch('/reset-password/:token', resetPassword)

router.use(authProtect)

router.get('/refresh-token', refreshAccessToken)
router.patch('/update-password', updatePassword)

export default router
