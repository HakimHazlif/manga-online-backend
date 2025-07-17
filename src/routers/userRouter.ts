import express from 'express'
import { login, signup } from '../controllers/AuthController'
import { getAllUser } from '../controllers/userController'

const router = express.Router()

router.post('/signup', signup)
router.post('/login', login)

router.get('/', getAllUser)

export default router
