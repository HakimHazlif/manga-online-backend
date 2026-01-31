import { ormConfiguration } from '../config/db'
import { AuthorController } from '../controllers/author.controller'
import { AuthorService } from '../services/author.service'

const { service: authorService, controller: authorController } =
  ormConfiguration.createModule('Author', AuthorService, AuthorController)

export { authorService, authorController }
