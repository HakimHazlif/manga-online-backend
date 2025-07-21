import express from 'express'
import {
  authProtect,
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

router.post('/signup', signup)
router.post('/login', login)
router.get('/logout', logout)

router.post('/forgetPassword', forgetPassword)
router.patch('/resetPassword/:token', resetPassword)

router.use(authProtect, restrictTo('admin'))
router.get('/', getAllUser)
router.get('/:id', validRequiredParams(), getUser)

export default router
