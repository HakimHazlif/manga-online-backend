import express from 'express'
import {
  authProtect,
  confirmSignupToken,
  forgetPassword,
  login,
  logout,
  resetPassword,
  restrictTo,
  signup
} from '../controllers/authController'
import { getAllUser, getUser } from '../controllers/userController'
import { validRequiredParams } from '../controllers/handleFactory'

const router = express.Router()

router.post('/login', login)
router.get('/logout', logout)

router.post('/signup', signup)
router.patch('/confirm-signup/:token', confirmSignupToken)

router.post('/forget-password', forgetPassword)
router.patch('/reset-password/:token', resetPassword)

router.use(authProtect, restrictTo('admin'))
router.get('/', getAllUser)
router.get('/:id', validRequiredParams(), getUser)

export default router
