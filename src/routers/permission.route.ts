import express from 'express'
import { getPermissionByRole } from '../controllers/permissions.controller'

const router = express.Router()

router.get('/role/:role', getPermissionByRole)

export default router
