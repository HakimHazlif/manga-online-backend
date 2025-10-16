import express from 'express'
import { oAuthController } from '../config/instances'

const router = express.Router()

router.get('/google/url', oAuthController.getGoogleAuthUrl)
router.post('/google/callback', oAuthController.handleGoogleCallback)
router.post('/link/google', oAuthController.linkGoogleAccount)

router.get('/x/url', oAuthController.getXAuthUrl)
router.post('/x/callback', oAuthController.handleXCallback)
router.post('/link/x', oAuthController.linkXAccount)

router.delete('/unlink/:provider', oAuthController.unlinkOAuthAccount)

export default router
