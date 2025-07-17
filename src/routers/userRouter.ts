import express from 'express'
import { login, signup } from '../controllers/AuthController'
import { getAllUser, getUser } from '../controllers/userController'

const router = express.Router()

router.post('/signup', signup)
router.post('/login', login)

router.get('/', getAllUser)
router.get('/:id', getUser)

export default router
