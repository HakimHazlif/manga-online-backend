import express from 'express'
import { getAllUser, getUser } from '../controllers/user.controller'
import { validRequiredParams } from '../middlewares/request.middleware'
import { authProtect, restrictTo } from '../middlewares/protect.middleware'

const router = express.Router()

router.use(authProtect, restrictTo('view_users', 'edit_users', 'delete_users'))

router.get('/', getAllUser)
router.get('/:id', validRequiredParams(), getUser)

export default router
