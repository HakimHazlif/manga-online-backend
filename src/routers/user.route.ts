import express from 'express'
import { restrictTo } from '../controllers/auth.controller'
import { getAllUser, getUser } from '../controllers/user.controller'
import { validRequiredParams } from '../middlewares/request.middleware'
import { authProtect } from '../middlewares/protect.middleware'

const router = express.Router()

router.use(authProtect, restrictTo('admin'))

router.get('/', getAllUser)
router.get('/:id', validRequiredParams(), getUser)

export default router
