import { composer } from '../../config/ormModule'
import { CategoryController } from './category.controller'
import { CategoryService } from './category.service'

const {
  service: categoryService,
  controller: categoryController,
  repository: categoryRepository
} = composer.createModule('Category', CategoryService, CategoryController)

export { categoryService, categoryController, categoryRepository }
