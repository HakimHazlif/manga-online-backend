import express from 'express'
import {
  authProtect,
  login,
  logout,
  restrictTo,
  signup
} from '../controllers/authController'
import { getAllUser, getUser } from '../controllers/userController'
import { validRequiredParams } from '../controllers/handleFactory'

const router = express.Router()

router.post('/signup', signup)
router.post('/login', login)
router.get('/logout', logout)

router.use(authProtect, restrictTo('admin'))
router.get('/', getAllUser)
router.get('/:id', validRequiredParams(), getUser)

export default router
