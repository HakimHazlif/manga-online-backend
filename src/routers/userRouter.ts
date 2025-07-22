import express from 'express'
import { authProtect, restrictTo } from '../controllers/authController'
import { getAllUser, getUser } from '../controllers/userController'
import { validRequiredParams } from '../controllers/handleFactory'

const router = express.Router()

router.use(authProtect, restrictTo('admin'))

router.get('/', getAllUser)
router.get('/:id', validRequiredParams(), getUser)

export default router
