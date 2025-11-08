import express from 'express'
import { authController } from '../config/instances'

const router = express.Router({ mergeParams: true })

router.use(authController.authProtect)

export default router
