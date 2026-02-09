import ormModule from '../../config/ormModule'
import { UserController } from './user.controller'
import { UserService } from './user.service'

const { service: userService, controller: userController } =
  ormModule.createModule('User', UserService, UserController)

export { userService, userController }
