import express from 'express'
import { oauthController } from './oauth.module'

const router = express.Router()

router.get('/google/url', oauthController.getGoogleAuthUrl)
router.post('/google/callback', oauthController.handleGoogleCallback)
router.post('/link/google', oauthController.linkGoogleAccount)

router.get('/x/url', oauthController.getXAuthUrl)
router.post('/x/callback', oauthController.handleXCallback)
router.post('/link/x', oauthController.linkXAccount)

router.delete('/unlink/:provider', oauthController.unlinkOAuthAccount)

export default router
