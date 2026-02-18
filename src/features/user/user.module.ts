import { passwordController, tokenController } from '../../config/instances'
import { composer } from '../../config/ormModule'

const userComposer = composer.createUserComposer(
  passwordController,
  tokenController
)

const { userService, userController, userRepository } =
  userComposer.getUserModule()

export { userComposer, userController, userService, userRepository }
