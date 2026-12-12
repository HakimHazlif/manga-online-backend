import { composer } from '../../config/ormModule'
import { CategoryController } from './category.controller'
import { CategoryService } from './category.service'
import { ICategoryManga } from './categoryManga.interface'

const categoryMangaRepository =
  composer.getRepository<ICategoryManga>('CategoryManga')

const {
  service: categoryService,
  controller: categoryController,
  repository: categoryRepository
} = composer.createModule('Category', CategoryService, CategoryController, {
  injectIntoService: [categoryMangaRepository]
})

export { categoryService, categoryController, categoryRepository }
