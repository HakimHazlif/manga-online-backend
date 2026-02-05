import ormModule from '../../config/ormModule'
import { AuthorController } from './author.controller'
import { AuthorService } from './author.service'

const { service: authorService, controller: authorController } =
  ormModule.createModule('Author', AuthorService, AuthorController)

export { authorService, authorController }
