import { ormConfiguration } from '../../config/db'
import { AuthorController } from './author.controller'
import { AuthorService } from './author.service'

const { service: authorService, controller: authorController } =
  ormConfiguration.createModule('Author', AuthorService, AuthorController)

export { authorService, authorController }
