import { userComposer } from '../user.module'

export const { authService, authController } = userComposer.getAuthModule()
