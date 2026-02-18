import { composer } from '../../config/ormModule'
import { CategoryController } from './category.controller'
import { CategoryService } from './category.service'

const { service: categoryService, controller: categoryController } =
  composer.createModule('Category', CategoryService, CategoryController)

export { categoryService, categoryController }
