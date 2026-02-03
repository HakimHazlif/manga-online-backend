import { ormConfiguration } from '../../config/db'
import { CategoryController } from './category.controller'
import { CategoryService } from './category.service'

const { service: categoryService, controller: categoryController } =
  ormConfiguration.createModule('Category', CategoryService, CategoryController)

export { categoryService, categoryController }
