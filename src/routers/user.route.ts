import express from 'express'
import { authProtect, restrictTo } from '../controllers/auth.controller'
import { getAllUser, getUser } from '../controllers/user.controller'
import { validRequiredParams } from '../controllers/handleFactory'

const router = express.Router()

router.use(authProtect, restrictTo('admin'))

router.get('/', getAllUser)
router.get('/:id', validRequiredParams(), getUser)

export default router
