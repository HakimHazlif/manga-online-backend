import express from 'express'
import { login, signup } from '../controllers/AuthController'
import { getAllUser, getUser } from '../controllers/userController'
import { validRequiredParams } from '../controllers/handleFactory'

const router = express.Router()

router.post('/signup', signup)
router.post('/login', login)

router.get('/', getAllUser)
router.get('/:id', validRequiredParams(), getUser)

export default router
