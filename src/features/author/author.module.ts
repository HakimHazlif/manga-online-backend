import { composer, ormModule } from '../../config/ormModule'
import { AuthorController } from './author.controller'
import { AuthorService } from './author.service'

const authorMangaRepository = composer.getRepository('AuthorManga')

const { service: authorService, controller: authorController } =
  composer.createModule('Author', AuthorService, AuthorController, {
    injectIntoService: [authorMangaRepository]
  })

export { authorService, authorController }
