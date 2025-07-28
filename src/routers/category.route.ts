import express from 'express'
import { sanitizeBodyFields } from '../middlewares/request.middleware'
import { createCategory } from '../controllers/category.controller'
import { authProtect, restrictTo } from '../middlewares/protect.middleware'

const router = express.Router()

// router.use(authProtect, restrictTo('add_category'))
router.post('/', sanitizeBodyFields('add'), createCategory)

export default router
