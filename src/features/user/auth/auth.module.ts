import { passwordController, tokenController } from '../../../config/instances'
import ormModule from '../../../config/ormModule'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { userService } from '../user.module'

const { service: authService, controller: authController } =
  ormModule.createModule('User', AuthService, AuthController, {
    injectIntoService: [passwordController],
    injectIntoController: [userService, passwordController, tokenController]
  })

export { authService, authController }
