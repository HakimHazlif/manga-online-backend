import express from 'express'
import { authProtect, restrictTo } from '../middlewares/protect.middleware'
import { createComment } from '../controllers/comment.controller'

const router = express.Router({ mergeParams: true })

router.post('/', authProtect, restrictTo('add_comment'), createComment)

export default router
