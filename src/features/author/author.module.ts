import { composer, ormModule } from '../../config/ormModule'
import { AuthorController } from './author.controller'
import { AuthorService } from './author.service'

const { service: authorService, controller: authorController } =
  composer.createModule('Author', AuthorService, AuthorController, {
    injectIntoService: [ormModule]
  })

export { authorService, authorController }
