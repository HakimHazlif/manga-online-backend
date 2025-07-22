import express from 'express'
import {
  authProtect,
  confirmSignupToken,
  forgetPassword,
  login,
  logout,
  refreshAccessToken,
  resetPassword,
  signup,
  updatePassword
} from '../controllers/auth.controller'

const router = express.Router()

router.post('/login', login)
router.get('/logout', logout)

router.post('/signup', signup)
router.patch('/confirm-signup/:token', confirmSignupToken)

router.post('/forget-password', forgetPassword)
router.patch('/reset-password/:token', resetPassword)

router.use(authProtect)

router.get('/refresh-token', refreshAccessToken)
router.patch('/update-password', updatePassword)

export default router
